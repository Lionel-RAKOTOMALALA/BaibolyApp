import React from 'react';
import { Text, Image, StyleSheet, TextStyle } from 'react-native';

const NAME_IMG: Record<string, any> = {
  '⟦YHWH⟧': require('../../assets/names/yhwh.png'),
  '⟦MASHIAH⟧': require('../../assets/names/mashiah.png'),
};

const SPLIT = /(⟦YHWH⟧|⟦MASHIAH⟧)/;

interface SacredTextProps {
  text: string;
  size?: number;
  color?: string;
  style?: TextStyle;
  bold?: boolean;
  italic?: boolean;
}

export function SacredText({ text, size = 17, color, style, bold, italic }: SacredTextProps) {
  const parts = text.split(SPLIT);
  return (
    <Text
      style={[
        {
          fontSize: size,
          lineHeight: size * 1.7,
          color,
          fontWeight: bold ? 'bold' : 'normal',
          fontStyle: italic ? 'italic' : 'normal',
        },
        style,
      ]}>
      {parts.map((part, i) =>
        NAME_IMG[part] ? (
          <Image
            key={i}
            source={NAME_IMG[part]}
            style={{
              width: size * 2.6,
              height: size * 1.0,
              resizeMode: 'contain',
            }}
          />
        ) : (
          <Text key={i}>{part}</Text>
        )
      )}
    </Text>
  );
}
