import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from "react-native-svg";
import { EquipamentoETE } from "../types/ete";
import { useTheme } from "../contexts/ThemeContext";

interface Props {
  equipamentos: EquipamentoETE[];
  onSelectEquipamento: (equipamento: EquipamentoETE) => void;
}

export function EteDiagram({ equipamentos, onSelectEquipamento }: Props) {
  const { theme } = useTheme();

  function getEquipamento(id: string) {
    return equipamentos.find((e) => e.id === id);
  }

  function getStatusColor(id: string) {
    const eq = getEquipamento(id);
    if (!eq) return theme.textSecondary;
    if (eq.status === "OPERANDO") return theme.severity.ESTAVEL.main;
    if (eq.status === "PARADO") return theme.severity.ATENCAO.main;
    return theme.severity.CRITICO.main;
  }

  function handlePress(id: string) {
    const eq = getEquipamento(id);
    if (eq) {
      onSelectEquipamento(eq);
    }
  }

  const pipeColor = theme.border;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          Diagrama Esquemático da ETE
        </Text>
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          Toque em um equipamento no diagrama ou na lista abaixo para inspecionar
        </Text>
      </View>

      <Svg width="100%" height={225} viewBox="0 0 360 225">
        {/* Tubulações principais */}
        <Line x1="8" y1="95" x2="30" y2="95" stroke={pipeColor} strokeWidth="5" />
        <Line x1="66" y1="95" x2="86" y2="95" stroke={pipeColor} strokeWidth="5" />
        <Line x1="158" y1="95" x2="178" y2="95" stroke={pipeColor} strokeWidth="5" />
        <Line x1="254" y1="95" x2="274" y2="95" stroke={pipeColor} strokeWidth="5" />
        <Line x1="346" y1="95" x2="358" y2="95" stroke={pipeColor} strokeWidth="5" />

        {/* Tubulação de ar do Soprador para Aeração */}
        <Line
          x1="216"
          y1="42"
          x2="216"
          y2="60"
          stroke={theme.primary}
          strokeWidth="3"
          strokeDasharray="4 3"
        />

        {/* Linha de Retorno de Lodo */}
        <Path
          d="M 310 130 L 310 180 L 216 180 L 216 130"
          fill="none"
          stroke={pipeColor}
          strokeWidth="4"
        />

        {/* 1. Bomba de Recalque */}
        <G>
          <Circle
            cx="48"
            cy="95"
            r="19"
            fill={getStatusColor("bomba-recalque")}
            stroke={theme.surface}
            strokeWidth="2"
            onPress={() => handlePress("bomba-recalque")}
          />
          <SvgText
            x="48"
            y="99"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="bold"
            textAnchor="middle"
            onPress={() => handlePress("bomba-recalque")}
          >
            B-01
          </SvgText>
          <SvgText
            x="48"
            y="128"
            fill={theme.textSecondary}
            fontSize="9"
            textAnchor="middle"
          >
            Bomba
          </SvgText>
        </G>

        {/* 2. Tanque de Equalização */}
        <G>
          <Rect
            x="86"
            y="60"
            width="72"
            height="70"
            rx="8"
            fill={getStatusColor("tanque-equalizacao")}
            stroke={theme.surface}
            strokeWidth="2"
            onPress={() => handlePress("tanque-equalizacao")}
          />
          <SvgText
            x="122"
            y="92"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="bold"
            textAnchor="middle"
            onPress={() => handlePress("tanque-equalizacao")}
          >
            TQ-01
          </SvgText>
          <SvgText
            x="122"
            y="106"
            fill="#FFFFFF"
            fontSize="9"
            textAnchor="middle"
            onPress={() => handlePress("tanque-equalizacao")}
          >
            Equalização
          </SvgText>
        </G>

        {/* 3. Soprador 01 */}
        <G>
          <Rect
            x="181"
            y="10"
            width="70"
            height="32"
            rx="6"
            fill={getStatusColor("soprador-01")}
            stroke={theme.surface}
            strokeWidth="2"
            onPress={() => handlePress("soprador-01")}
          />
          <SvgText
            x="216"
            y="30"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="bold"
            textAnchor="middle"
            onPress={() => handlePress("soprador-01")}
          >
            Soprador
          </SvgText>
        </G>

        {/* 4. Tanque de Aeração */}
        <G>
          <Rect
            x="178"
            y="60"
            width="76"
            height="70"
            rx="8"
            fill={getStatusColor("tanque-aeracao")}
            stroke={theme.surface}
            strokeWidth="2"
            onPress={() => handlePress("tanque-aeracao")}
          />
          <SvgText
            x="216"
            y="92"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="bold"
            textAnchor="middle"
            onPress={() => handlePress("tanque-aeracao")}
          >
            TQ-02
          </SvgText>
          <SvgText
            x="216"
            y="106"
            fill="#FFFFFF"
            fontSize="9"
            textAnchor="middle"
            onPress={() => handlePress("tanque-aeracao")}
          >
            Aeração
          </SvgText>
        </G>

        {/* 5. Decantador Secundário */}
        <G>
          <Rect
            x="274"
            y="60"
            width="72"
            height="70"
            rx="8"
            fill={getStatusColor("tanque-decantador")}
            stroke={theme.surface}
            strokeWidth="2"
            onPress={() => handlePress("tanque-decantador")}
          />
          <SvgText
            x="310"
            y="92"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="bold"
            textAnchor="middle"
            onPress={() => handlePress("tanque-decantador")}
          >
            DEC-01
          </SvgText>
          <SvgText
            x="310"
            y="106"
            fill="#FFFFFF"
            fontSize="9"
            textAnchor="middle"
            onPress={() => handlePress("tanque-decantador")}
          >
            Decantador
          </SvgText>
        </G>

        {/* 6. Válvula de Retorno de Lodo */}
        <G>
          <Circle
            cx="263"
            cy="180"
            r="16"
            fill={getStatusColor("valvula-retorno")}
            stroke={theme.surface}
            strokeWidth="2"
            onPress={() => handlePress("valvula-retorno")}
          />
          <SvgText
            x="263"
            y="184"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="bold"
            textAnchor="middle"
            onPress={() => handlePress("valvula-retorno")}
          >
            V-01
          </SvgText>
          <SvgText
            x="263"
            y="210"
            fill={theme.textSecondary}
            fontSize="9"
            textAnchor="middle"
          >
            Retorno de Lodo
          </SvgText>
        </G>

        {/* Rótulos Entrada e Saída */}
        <SvgText x="14" y="84" fill={theme.textSecondary} fontSize="8">
          Entrada
        </SvgText>
        <SvgText x="332" y="84" fill={theme.textSecondary} fontSize="8">
          Saída
        </SvgText>
      </Svg>

      {/* Legenda de Cores */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.dot,
              { backgroundColor: theme.severity.ESTAVEL.main },
            ]}
          />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>
            Operando
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.dot,
              { backgroundColor: theme.severity.ATENCAO.main },
            ]}
          />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>
            Parado
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.dot,
              { backgroundColor: theme.severity.CRITICO.main },
            ]}
          />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>
            Falha
          </Text>
        </View>
      </View>

      {/* Acesso rápido aos equipamentos carregados */}
      {equipamentos.length === 0 ? (
        <Text style={[styles.waitingText, { color: theme.textSecondary }]}>
          Aguardando dados dos equipamentos do Firebase... Toque em um botão do
          Simulador acima.
        </Text>
      ) : (
        <View style={styles.chipsWrap}>
          {equipamentos.map((eq) => (
            <TouchableOpacity
              key={eq.id}
              onPress={() => onSelectEquipamento(eq)}
              style={[
                styles.equipChip,
                {
                  backgroundColor: theme.background,
                  borderColor: getStatusColor(eq.id),
                },
              ]}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: getStatusColor(eq.id) },
                ]}
              />
              <Text style={[styles.chipText, { color: theme.text }]}>
                {eq.nome}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  header: {
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
  },
  hint: {
    fontSize: 12,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#64748B44",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    fontWeight: "600",
  },
  waitingText: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 12,
    fontStyle: "italic",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  equipChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "600",
  },
});