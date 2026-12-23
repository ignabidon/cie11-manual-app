import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { FamilyShape } from '../../theme';

interface FamilyShapeMarkProps {
  shape: FamilyShape;
  color: string;
  size?: number;
}

/**
 * Marca geométrica decorativa que acompaña siempre al color y al texto
 * de cada una de las 8 familias cromáticas (accesibilidad para daltonismo).
 */
export const FamilyShapeMark: React.FC<FamilyShapeMarkProps> = ({
  shape,
  color,
  size = 14,
}) => {
  const s = size;
  const h = s / 2;

  return (
    <View
      style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        {shape === 'circle' && <Circle cx={h} cy={h} r={h - 1} fill={color} />}
        {shape === 'square' && (
          <Rect x={1.5} y={1.5} width={s - 3} height={s - 3} rx={Math.max(2, s * 0.14)} fill={color} />
        )}
        {shape === 'triangle' && (
          <Polygon points={`${h},1.2 ${s - 1},${s - 1.2} 1,${s - 1.2}`} fill={color} />
        )}
        {shape === 'diamond' && (
          <Polygon points={`${h},1 ${s - 1},${h} ${h},${s - 1} 1,${h}`} fill={color} />
        )}
        {shape === 'arch' && (
          <Path
            d={`M1 ${s * 0.78}A${h - 1} ${h - 1} 0 0 1 ${s - 1} ${s * 0.78}Z`}
            fill={color}
          />
        )}
        {shape === 'hexagon' && (
          <Polygon
            points={`${h},1 ${s - 1.4},${s * 0.27} ${s - 1.4},${s * 0.73} ${h},${s - 1} 1.4,${s * 0.73} 1.4,${s * 0.27}`}
            fill={color}
          />
        )}
        {shape === 'star4' && (
          <Path
            d={`M${h} 0.6 Q${h + 0.9} ${h - 0.9} ${s - 0.6} ${h} Q${h + 0.9} ${h + 0.9} ${h} ${s - 0.6} Q${h - 0.9} ${h + 0.9} 0.6 ${h} Q${h - 0.9} ${h - 0.9} ${h} 0.6 Z`}
            fill={color}
          />
        )}
        {shape === 'pentagon' && (
          <Polygon
            points={`${h},1 ${s - 1},${s * 0.4} ${s * 0.8},${s - 1} ${s * 0.2},${s - 1} 1,${s * 0.4}`}
            fill={color}
          />
        )}
      </Svg>
    </View>
  );
};
