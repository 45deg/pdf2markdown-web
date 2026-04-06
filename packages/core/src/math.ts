import type { NumberCluster } from "./types";

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  return sorted[middle];
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function clusterNumbers(values: number[], tolerance: number): NumberCluster[] {
  if (values.length === 0) {
    return [];
  }

  const sorted = [...values].sort((a, b) => a - b);
  const clusters: { sum: number; count: number; center: number }[] = [];

  for (const value of sorted) {
    const cluster = clusters[clusters.length - 1];
    if (!cluster || Math.abs(value - cluster.center) > tolerance) {
      clusters.push({ sum: value, count: 1, center: value });
      continue;
    }

    cluster.sum += value;
    cluster.count += 1;
    cluster.center = cluster.sum / cluster.count;
  }

  return clusters.map((cluster) => ({ center: cluster.center, count: cluster.count }));
}

function uppercaseRatio(text: string): number {
  const letters = text.match(/\p{L}/gu);
  if (!letters || letters.length === 0) {
    return 0;
  }

  let uppercaseCount = 0;
  for (const letter of letters) {
    if (letter === letter.toUpperCase() && letter !== letter.toLowerCase()) {
      uppercaseCount += 1;
    }
  }

  return uppercaseCount / letters.length;
}

export { average, clusterNumbers, median, toNumber, uppercaseRatio };

