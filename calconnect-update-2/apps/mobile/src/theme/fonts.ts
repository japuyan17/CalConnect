import { EBGaramond_700Bold } from '@expo-google-fonts/eb-garamond/700Bold';
import { EBGaramond_800ExtraBold } from '@expo-google-fonts/eb-garamond/800ExtraBold';
import { HankenGrotesk_400Regular } from '@expo-google-fonts/hanken-grotesk/400Regular';
import { HankenGrotesk_500Medium } from '@expo-google-fonts/hanken-grotesk/500Medium';
import { HankenGrotesk_600SemiBold } from '@expo-google-fonts/hanken-grotesk/600SemiBold';
import { HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk/700Bold';

export const fontFiles = {
  EBGaramond_700Bold,
  EBGaramond_800ExtraBold,
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
};

export const f = {
  serif: 'EBGaramond_700Bold',
  serifHeavy: 'EBGaramond_800ExtraBold',
  sans: 'HankenGrotesk_400Regular',
  sansMedium: 'HankenGrotesk_500Medium',
  sansSemi: 'HankenGrotesk_600SemiBold',
  sansBold: 'HankenGrotesk_700Bold',
} as const;
