import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Line,
  Polyline,
  Text as SvgText,
} from "react-native-svg";
import { useTheme } from "../contexts/ThemeContext";
import { RegistroAnalise } from "../types/ete";

interface Props {
  titulo: string;
  unidade: string;
  faixaIdeal: string;
  dados: RegistroAnalise[];
}

function formatarDataCurta(iso: string) {
  const d = new Date(iso);
  const dia = String(d.getDate()).padStart(2, "0");
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  return `${dia}/${mes}`;
}

export function ParameterChart({ titulo, unidade, faixaIdeal, dados }: Props) {
  const { theme } = useTheme();

  // Ordena do mais antigo para o mais recente e limita aos últimos 8 pontos para leitura limpa
  const serie = [...dados]
    .sort(
      (a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime()
    )
    .slice(-8);

  const width = 320;
  const height = 185;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 24;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const valores = serie.map((item) => item.valor);
  const rawMin = valores.length > 0 ? Math.min(...valores) : 0;
  const rawMax = valores.length > 0 ? Math.max(...valores) : 10;
  const paddingRange = rawMax === rawMin ? Math.max(1, rawMax * 0.2) : (rawMax - rawMin) * 0.15;
  const minY = Math.max(0, rawMin - paddingRange);
  const maxY = rawMax + paddingRange;
  const rangeY = maxY - minY || 1;

  const pontos = serie.map((item, idx) => {
    const x =
      serie.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (serie.length - 1)) * plotW;
    const y = padTop + plotH - ((item.valor - minY) / rangeY) * plotH;
    return { x, y, item };
  });

  const polylinePoints = pontos.map((p) => `${p.x},${p.y}`).join(" ");
  const midYVal = (minY + maxY) / 2;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          Evolução — {titulo}
        </Text>
        <Text style={[styles.ideal, { color: theme.textSecondary }]}>
          Meta: {faixaIdeal}
        </Text>
      </View>

      {serie.length === 0 ? (
        <View style={styles.empty}>
          <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: "center" }}>
            Sem medições neste período para {titulo}. Registre uma nova análise
            ou gere dados de exemplo abaixo.
          </Text>
        </View>
      ) : (
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          {/* Linhas de grade horizontais (topo, meio, base) */}
          {[
            { y: padTop, val: maxY },
            { y: padTop + plotH / 2, val: midYVal },
            { y: padTop + plotH, val: minY },
          ].map((linha, i) => (
            <React.Fragment key={i}>
              <Line
                x1={padLeft}
                y1={linha.y}
                x2={width - padRight}
                y2={linha.y}
                stroke={theme.border}
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <SvgText
                x={padLeft - 6}
                y={linha.y + 4}
                fontSize="9"
                fill={theme.textSecondary}
                textAnchor="end"
              >
                {linha.val.toFixed(1)}
              </SvgText>
            </React.Fragment>
          ))}

          {/* Linha da série temporal */}
          {pontos.length > 1 && (
            <Polyline
              points={polylinePoints}
              fill="none"
              stroke={theme.primary}
              strokeWidth="2.5"
            />
          )}

          {/* Pontos, valores e datas */}
          {pontos.map((p, idx) => (
            <React.Fragment key={p.item.id || idx}>
              <Circle
                cx={p.x}
                cy={p.y}
                r="4.5"
                fill={theme.primary}
                stroke={theme.surface}
                strokeWidth="1.5"
              />
              <SvgText
                x={p.x}
                y={p.y - 9}
                fontSize="9"
                fontWeight="bold"
                fill={theme.text}
                textAnchor="middle"
              >
                {p.item.valor}
              </SvgText>
              <SvgText
                x={p.x}
                y={height - 8}
                fontSize="8.5"
                fill={theme.textSecondary}
                textAnchor="middle"
              >
                {formatarDataCurta(p.item.criadoEm)}
              </SvgText>
            </React.Fragment>
          ))}
        </Svg>
      )}

      {serie.length > 0 && (
        <Text style={[styles.footerNote, { color: theme.textSecondary }]}>
          Unidade: {unidade} • Exibindo {serie.length} leitura(s) mais recente(s)
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
  },
  ideal: {
    fontSize: 11,
    fontWeight: "600",
  },
  empty: {
    height: 120,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  footerNote: {
    fontSize: 11,
    marginTop: 4,
    textAlign: "right",
  },
});