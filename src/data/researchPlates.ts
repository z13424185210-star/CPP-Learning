export interface Plate {
  file: string;
  title: string;
  width: number;
  height: number;
  pdf?: string;
}

export interface Region { x: number; y: number; width: number; height: number }

export const researchUrl = (file: string) => import.meta.env.BASE_URL + 'research/' + file;

export const architecture: Plate = {
  file: 'HiPR_RF_architecture_clean.png', pdf: 'HiPR_RF_architecture_clean.pdf',
  title: 'Gaussian Ours · 最终模型架构原图', width: 1760, height: 834,
};

const plate = (file: string, title: string, height: number): Plate => ({ file: file + '.svg', title, width: 515.52, height });
export const figures = {
  masking: plate('Fig02_Masking_and_Hierarchy', 'Fig02 · 遮盖机制与层级候选', 275.76),
  gaussian: plate('Fig03_Gaussian_Compatibility', 'Fig03 · Gaussian 兼容度与结构化融合', 205.2),
  split: plate('Fig04_Recording_Disjoint_Protocol', 'Fig04 · 录制级隔离与近远未知', 208.356),
  training: plate('Fig05_Stagewise_Training', 'Fig05 · 分阶段参数更新策略', 244.8),
  results: plate('Fig06_Benchmark_Metrics', 'Fig06 · 五种方法的六项测试指标', 279.36),
  tradeoffs: plate('Fig07ab_Thresholded_Tradeoffs', 'Fig07(a,b) · 已知分类与近远未知误接收', 186),
  diagnostics: plate('Fig08_Training_and_Mechanism_Diagnostics', 'Fig08 · 离散验证检查点与机制诊断', 313.2),
  complexity: plate('Fig09_Parameter_Complexity', 'Fig09 · 模型总量与参数组成', 183.6),
};
