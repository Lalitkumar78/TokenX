// Baseline heuristic estimator used at booking time. This runs synchronously and
// cheaply on every booking, so it should NOT call an external AI API directly.
// A separate cron job (ai/peakHourAnalyzer.js) can periodically call Gemini to
// recompute smarter per-branch/per-hour multipliers and store them, which this
// function then reads instead of calling Gemini inline.
//
// Formula: estimatedWait = (peopleAheadInQueue) * (avg service time) * (peak-hour multiplier)

const Token = require('../models/Token');

// In-memory cache of peak-hour multipliers, refreshed by the AI cron job.
// Shape: { [branchId]: { [hourOfDay]: multiplier } }
const peakHourMultipliers = {};

const setPeakHourMultiplier = (branchId, hour, multiplier) => {
  if (!peakHourMultipliers[branchId]) peakHourMultipliers[branchId] = {};
  peakHourMultipliers[branchId][hour] = multiplier;
};

const getPeakHourMultiplier = (branchId, hour) => {
  return peakHourMultipliers[branchId]?.[hour] ?? 1;
};

const estimateWaitTime = async ({ branchId, counterId, waitingCount, avgServiceTimeMinutes }) => {
  const currentHour = new Date().getHours();
  const multiplier = getPeakHourMultiplier(String(branchId), currentHour);

  const baseWait = waitingCount * (avgServiceTimeMinutes || 10);
  const adjustedWait = Math.round(baseWait * multiplier);

  return Math.max(adjustedWait, avgServiceTimeMinutes || 5);
};

module.exports = { estimateWaitTime, setPeakHourMultiplier, getPeakHourMultiplier };
