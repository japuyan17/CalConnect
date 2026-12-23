import { FieldValue, Timestamp } from 'firebase-admin/firestore';

const [cmd, a, b] = process.argv.slice(2);

async function main() {
  const { auth, db } = await import('../src/lib/firebase');

  switch (cmd) {
    case 'suspend':
    case 'unsuspend': {
      if (!a) throw new Error('usage: admin suspend|unsuspend <uid>');
      const suspend = cmd === 'suspend';
      const user = await db.collection('users').doc(a).get();
      if (!user.exists) throw new Error('No such user');
      await auth.setCustomUserClaims(a, { verified: !suspend, schoolId: user.get('schoolId') });
      if (suspend) await auth.revokeRefreshTokens(a);
      await user.ref.update({ status: suspend ? 'suspended' : 'active', updatedAt: FieldValue.serverTimestamp() });
      const prof = db.collection('profiles').doc(a);
      if ((await prof.get()).exists) await prof.update({ status: suspend ? 'suspended' : 'active' });
      console.log(`${cmd}ed ${a}`);
      break;
    }
    case 'reports': {
      const snap = await db.collection('reports').where('status', '==', 'open').orderBy('createdAt', 'desc').limit(50).get();
      snap.docs.forEach((d) => console.log(d.id, JSON.stringify(d.data())));
      break;
    }
    case 'resolve-report': {
      if (!a) throw new Error('usage: admin resolve-report <id>');
      await db.collection('reports').doc(a).update({ status: 'resolved', resolvedAt: FieldValue.serverTimestamp() });
      break;
    }
    case 'expire-qualifications': {
      const due = await db
        .collection('qualifications')
        .where('status', '==', 'active')
        .where('expiresAt', '<=', Timestamp.now())
        .get();
      for (const q of due.docs) {
        await q.ref.update({ status: 'expired' });
        const prof = db.collection('profiles').doc(q.get('uid'));
        if ((await prof.get()).exists) await prof.update({ subjects: FieldValue.arrayRemove(q.get('subjectId')) });
      }
      console.log(`Expired ${due.size} qualifications`);
      break;
    }
    case 'school-status': {
      if (!a || (b !== 'active' && b !== 'waitlist')) throw new Error('usage: admin school-status <schoolId> active|waitlist');
      await db.collection('schools').doc(a).update({ status: b });
      break;
    }
    default:
      console.log('commands: suspend <uid> | unsuspend <uid> | reports | resolve-report <id> | school-status <id> active|waitlist | expire-qualifications');
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
