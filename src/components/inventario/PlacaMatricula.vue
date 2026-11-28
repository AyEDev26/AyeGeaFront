<template>
  <span v-if="!texto" class="placa-vacia">—</span>
  <span v-else class="placa" role="img" :aria-label="texto">
    <span class="placa__banda" aria-hidden="true">
      <svg
        class="placa__estrellas"
        viewBox="0 0 20 14"
        width="14"
        height="10"
        aria-hidden="true"
        focusable="false"
      >
        <polygon v-for="(estrella, i) in estrellas" :key="i" :points="estrella" fill="#ffcc00" />
      </svg>
      <span class="placa__pais">E</span>
    </span>
    <span class="placa__texto">{{ texto }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ matricula: string | null | undefined }>();

const texto = computed(() => (props.matricula ?? '').trim().toUpperCase());

// 12 estrellas de 5 puntas en círculo, calculadas (sin imágenes).
const CENTRO_X = 10;
const CENTRO_Y = 7;
const RADIO_CIRCULO = 5.2;
const RADIO_EXTERIOR = 1.5;
const RADIO_INTERIOR = 0.6;

function crearEstrella(cx: number, cy: number): string {
  const puntos: string[] = [];
  for (let k = 0; k < 10; k++) {
    const radio = k % 2 === 0 ? RADIO_EXTERIOR : RADIO_INTERIOR;
    const angulo = -Math.PI / 2 + (k * Math.PI) / 5;
    puntos.push(
      `${(cx + radio * Math.cos(angulo)).toFixed(2)},${(cy + radio * Math.sin(angulo)).toFixed(2)}`,
    );
  }
  return puntos.join(' ');
}

const estrellas = Array.from({ length: 12 }, (_, i) => {
  const angulo = -Math.PI / 2 + (i * Math.PI) / 6;
  return crearEstrella(
    CENTRO_X + RADIO_CIRCULO * Math.cos(angulo),
    CENTRO_Y + RADIO_CIRCULO * Math.sin(angulo),
  );
});
</script>

<style scoped>
.placa {
  display: inline-flex;
  align-items: stretch;
  height: 24px;
  max-width: 100%;
  background: #fff;
  border: 1px solid #9e9e9e;
  border-radius: 4px;
  overflow: hidden;
  vertical-align: middle;
  box-sizing: border-box;
}

.placa__banda {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 16px;
  background: #003399;
  color: #fff;
  line-height: 1;
}

.placa__estrellas {
  display: block;
}

.placa__pais {
  font-size: 8px;
  font-weight: 700;
  line-height: 1;
}

.placa__texto {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  padding: 0 8px;
  overflow: hidden;
  color: #000;
  font-family: 'Roboto Mono', 'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.placa-vacia {
  color: inherit;
}
</style>
