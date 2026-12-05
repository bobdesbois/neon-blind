import { type AvatarId, couleurs } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { couleurAvatar, iconesAvatars } from '@/src/avatars';
import { lueur, transparence } from '@/src/neon';

type Props = {
  avatar: AvatarId;
  /** Diamètre en pixels. */
  taille?: number;
  /** Lueur plus forte (ex. avatar choisi). */
  allume?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Avatar rond néon : l'icône de l'avatar dans un cercle lumineux de sa couleur. */
export function AvatarNeon({ avatar, taille = 44, allume = false, style }: Props) {
  const couleur = couleurAvatar(avatar);
  return (
    <View
      style={[
        {
          width: taille,
          height: taille,
          borderRadius: taille / 2,
          borderWidth: allume ? 2 : 1,
          borderColor: couleur,
          backgroundColor: allume ? transparence(couleur, 0.18) : couleurs.carte,
          boxShadow: lueur(couleur, allume ? 16 : 8, allume ? 0.9 : 0.5),
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <SymbolView name={iconesAvatars[avatar]} tintColor={couleur} size={Math.round(taille * 0.5)} />
    </View>
  );
}
