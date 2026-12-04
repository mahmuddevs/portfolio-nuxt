<script setup lang="ts">
import * as echarts from 'echarts/core'
import { LineChart, type LineSeriesOption } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  type GridComponentOption,
  type TooltipComponentOption,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

type ChartOption = echarts.ComposeOption<
  LineSeriesOption | GridComponentOption | TooltipComponentOption
>

const props = withDefaults(
  defineProps<{
    labels: string[]
    data: number[]
    seriesName?: string
    color?: string
    heightClass?: string
    smooth?: number | boolean
  }>(),
  {
    seriesName: 'Value',
    heightClass: 'h-72',
    smooth: 0.45,
  },
)

const themeStore = useThemeStore()
const chartContainerRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

const isDark = computed(() => themeStore.activeTheme === 'dark')

const resolvedColor = computed(() => {
  if (props.color) return props.color
  return isDark.value ? '#38bdf8' : '#1e4976'
})

function buildAreaGradient(hexColor: string, darkMode: boolean) {
  const topAlpha = darkMode ? 0.24 : 0.16
  return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: `${hexColor}${Math.round(topAlpha * 255).toString(16).padStart(2, '0')}` },
    { offset: 1, color: `${hexColor}00` },
  ])
}

function buildChartOption(): ChartOption {
  const darkMode = isDark.value
  const lineColor = resolvedColor.value
  const axisLabelColor = darkMode ? '#94a3b8' : '#64748b'
  const splitLineColor = darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.28)'
  const axisLineColor = darkMode ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.35)'

  return {
    animationDuration: 550,
    animationEasing: 'cubicOut',
    grid: {
      top: 16,
      right: 14,
      bottom: 28,
      left: 36,
      containLabel: false,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: darkMode ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)',
      borderColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
      borderWidth: 1,
      padding: [8, 12],
      textStyle: {
        color: darkMode ? '#f8fafc' : '#0f172a',
        fontSize: 12,
      },
      axisPointer: {
        type: 'line',
        lineStyle: {
          color: lineColor,
          width: 1,
          type: 'dashed',
          opacity: 0.5,
        },
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.labels,
      axisLine: {
        show: true,
        lineStyle: {
          color: axisLineColor,
          width: 1,
        },
      },
      axisTick: { show: false },
      axisLabel: {
        color: axisLabelColor,
        fontSize: 11,
        margin: 10,
      },
    },
    yAxis: {
      type: 'value',
      min: 0,
      minInterval: 1,
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: axisLabelColor,
        fontSize: 11,
      },
      splitLine: {
        lineStyle: {
          type: 'dashed',
          color: splitLineColor,
        },
      },
    },
    series: [
      {
        name: props.seriesName,
        type: 'line',
        data: props.data,
        smooth: props.smooth,
        showSymbol: false,
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: {
          color: lineColor,
        },
        lineStyle: {
          color: lineColor,
          width: 2,
        },
        emphasis: {
          focus: 'series',
          itemStyle: {
            color: lineColor,
            borderColor: darkMode ? '#0f172a' : '#ffffff',
            borderWidth: 2,
          },
        },
        areaStyle: {
          color: /^#[0-9a-fA-F]{6}$/.test(lineColor)
            ? buildAreaGradient(lineColor, darkMode)
            : new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: darkMode ? 'rgba(56, 189, 248, 0.24)' : 'rgba(30, 73, 118, 0.16)' },
                { offset: 1, color: darkMode ? 'rgba(56, 189, 248, 0)' : 'rgba(30, 73, 118, 0)' },
              ]),
        },
      },
    ],
  }
}

function syncChart() {
  if (!chartInstance) return
  chartInstance.setOption(buildChartOption(), { notMerge: true })
}

onMounted(() => {
  const el = chartContainerRef.value
  if (!el) return

  chartInstance = echarts.init(el)
  syncChart()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      chartInstance?.resize()
    })
    resizeObserver.observe(el)
  }
})

watch(
  () => [props.labels, props.data, props.seriesName, props.color, props.smooth, isDark.value],
  () => {
    syncChart()
  },
  { deep: true },
)

onUnmounted(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div ref="chartContainerRef" class="w-full" :class="heightClass" />
</template>
