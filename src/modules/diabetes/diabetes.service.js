'use strict';

const { prisma } = require('../../config/database');

async function getRecords(patientId, { page = 1, limit = 20, from, to } = {}) {
  const skip = (page - 1) * limit;
  const where = {
    patientId,
    ...(from || to
      ? {
          recordedAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
  };

  const [records, total] = await Promise.all([
    prisma.diabetesRecord.findMany({
      where,
      skip,
      take: limit,
      orderBy: { recordedAt: 'desc' },
    }),
    prisma.diabetesRecord.count({ where }),
  ]);

  return {
    records,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  };
}

async function getRecord(id, patientId) {
  const record = await prisma.diabetesRecord.findFirst({ where: { id, patientId } });
  if (!record) {
    const err = new Error('Record not found');
    err.statusCode = 404;
    throw err;
  }
  return record;
}

async function addRecord(patientId, data) {
  const { hba1c, fastingBS, ppbs, weight, height, systolicBP, diastolicBP, footExam, eyeExam, medicationAdherence, notes, recordedAt } = data;

  let bmi = data.bmi || null;
  if (weight && height && !bmi) {
    const heightM = height / 100;
    bmi = parseFloat((weight / (heightM * heightM)).toFixed(2));
  }

  return prisma.diabetesRecord.create({
    data: {
      patientId,
      hba1c: hba1c != null ? parseFloat(hba1c) : null,
      fastingBS: fastingBS != null ? parseFloat(fastingBS) : null,
      ppbs: ppbs != null ? parseFloat(ppbs) : null,
      weight: weight != null ? parseFloat(weight) : null,
      bmi,
      systolicBP: systolicBP != null ? parseInt(systolicBP, 10) : null,
      diastolicBP: diastolicBP != null ? parseInt(diastolicBP, 10) : null,
      footExam: footExam || null,
      eyeExam: eyeExam || null,
      medicationAdherence: medicationAdherence || null,
      notes: notes || null,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
}

async function updateRecord(id, patientId, data) {
  await getRecord(id, patientId);

  const allowed = ['hba1c', 'fastingBS', 'ppbs', 'weight', 'bmi', 'systolicBP', 'diastolicBP', 'footExam', 'eyeExam', 'medicationAdherence', 'notes', 'recordedAt'];
  const updateData = {};
  for (const key of allowed) {
    if (data[key] !== undefined) updateData[key] = data[key];
  }

  return prisma.diabetesRecord.update({ where: { id }, data: updateData });
}

async function getComplications(patientId) {
  const latest = await prisma.diabetesComplications.findFirst({
    where: { patientId },
    orderBy: { recordedAt: 'desc' },
  });
  return latest;
}

async function addComplications(patientId, data) {
  const {
    retinopathyGrade, retinopathyStatus, nephropathyStatus, neuropathyPresent,
    footRiskLevel, cvRisk, eGFR, uacr, ldl, hdl, triglycerides, totalCholesterol,
    notes, recordedAt,
  } = data;

  return prisma.diabetesComplications.create({
    data: {
      patientId,
      retinopathyGrade: retinopathyGrade != null ? parseInt(retinopathyGrade, 10) : null,
      retinopathyStatus: retinopathyStatus || null,
      nephropathyStatus: nephropathyStatus || null,
      neuropathyPresent: neuropathyPresent != null ? Boolean(neuropathyPresent) : null,
      footRiskLevel: footRiskLevel || null,
      cvRisk: cvRisk || null,
      eGFR: eGFR != null ? parseFloat(eGFR) : null,
      uacr: uacr != null ? parseFloat(uacr) : null,
      ldl: ldl != null ? parseFloat(ldl) : null,
      hdl: hdl != null ? parseFloat(hdl) : null,
      triglycerides: triglycerides != null ? parseFloat(triglycerides) : null,
      totalCholesterol: totalCholesterol != null ? parseFloat(totalCholesterol) : null,
      notes: notes || null,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
}

function clamp(val) {
  return Math.min(100, Math.max(0, val));
}

function calcGlycaemicRisk(records) {
  const hba1cValues = records.filter((r) => r.hba1c != null).map((r) => r.hba1c);
  if (hba1cValues.length === 0) return null;

  const latest = hba1cValues[0];
  let score;
  if (latest <= 6.5) score = 5;
  else if (latest <= 7.0) score = 20;
  else if (latest <= 7.5) score = 35;
  else if (latest <= 8.0) score = 50;
  else if (latest <= 9.0) score = 65;
  else if (latest <= 10.0) score = 80;
  else score = 95;

  if (hba1cValues.length >= 3) {
    const trend = hba1cValues[0] - hba1cValues[2];
    if (trend > 1) score += 10;
    else if (trend < -1) score -= 10;
  }

  const nonAdherent = records.filter(
    (r) => r.medicationAdherence && r.medicationAdherence.toLowerCase() === 'non-adherent'
  ).length;
  score += nonAdherent * 3;

  return clamp(Math.round(score));
}

function calcCardiovascularRisk(records, complications) {
  let score = 0;
  let factors = 0;

  const bpRecords = records.filter((r) => r.systolicBP != null && r.diastolicBP != null);
  if (bpRecords.length > 0) {
    const latest = bpRecords[0];
    if (latest.systolicBP >= 180 || latest.diastolicBP >= 120) score += 90;
    else if (latest.systolicBP >= 160 || latest.diastolicBP >= 100) score += 70;
    else if (latest.systolicBP >= 140 || latest.diastolicBP >= 90) score += 50;
    else if (latest.systolicBP >= 130 || latest.diastolicBP >= 80) score += 30;
    else score += 10;
    factors++;
  }

  if (complications) {
    if (complications.ldl != null) {
      if (complications.ldl >= 190) score += 90;
      else if (complications.ldl >= 160) score += 70;
      else if (complications.ldl >= 130) score += 50;
      else if (complications.ldl >= 100) score += 25;
      else score += 5;
      factors++;
    }
    if (complications.hdl != null) {
      if (complications.hdl < 40) score += 60;
      else if (complications.hdl < 50) score += 30;
      else score += 5;
      factors++;
    }
    if (complications.triglycerides != null) {
      if (complications.triglycerides >= 500) score += 80;
      else if (complications.triglycerides >= 200) score += 50;
      else if (complications.triglycerides >= 150) score += 20;
      else score += 5;
      factors++;
    }
    if (complications.cvRisk) {
      const cvMap = { low: 10, moderate: 40, high: 70, 'very high': 90 };
      const mapped = cvMap[complications.cvRisk.toLowerCase()];
      if (mapped !== undefined) {
        score += mapped;
        factors++;
      }
    }
  }

  if (factors === 0) return null;
  return clamp(Math.round(score / factors));
}

function calcRenalRisk(complications) {
  if (!complications) return null;
  let score = 0;
  let factors = 0;

  if (complications.eGFR != null) {
    if (complications.eGFR >= 90) score += 5;
    else if (complications.eGFR >= 60) score += 25;
    else if (complications.eGFR >= 45) score += 50;
    else if (complications.eGFR >= 30) score += 70;
    else if (complications.eGFR >= 15) score += 85;
    else score += 95;
    factors++;
  }

  if (complications.uacr != null) {
    if (complications.uacr < 30) score += 5;
    else if (complications.uacr < 300) score += 40;
    else score += 80;
    factors++;
  }

  if (complications.nephropathyStatus) {
    const nephMap = { none: 5, microalbuminuria: 35, macroalbuminuria: 65, 'end-stage': 95 };
    const mapped = nephMap[complications.nephropathyStatus.toLowerCase()];
    if (mapped !== undefined) {
      score += mapped;
      factors++;
    }
  }

  if (factors === 0) return null;
  return clamp(Math.round(score / factors));
}

function calcRetinalRisk(complications, records) {
  let score = 0;
  let factors = 0;

  if (complications?.retinopathyGrade != null) {
    const gradeMap = { 0: 5, 1: 25, 2: 50, 3: 75, 4: 95 };
    const mapped = gradeMap[complications.retinopathyGrade];
    if (mapped !== undefined) {
      score += mapped;
      factors++;
    }
  }

  if (complications?.retinopathyStatus) {
    const statusMap = { none: 5, mild: 25, moderate: 50, severe: 75, proliferative: 95 };
    const mapped = statusMap[complications.retinopathyStatus.toLowerCase()];
    if (mapped !== undefined) {
      score += mapped;
      factors++;
    }
  }

  const missedEye = records.filter((r) => r.eyeExam === 'missed' || r.eyeExam === 'overdue').length;
  if (missedEye > 0) {
    score += Math.min(missedEye * 5, 30);
    factors++;
  }

  if (factors === 0) return null;
  return clamp(Math.round(score / factors));
}

function calcPodiatricRisk(complications, records) {
  let score = 0;
  let factors = 0;

  if (complications?.footRiskLevel) {
    const footMap = { low: 10, moderate: 40, high: 70, 'very high': 90 };
    const mapped = footMap[complications.footRiskLevel.toLowerCase()];
    if (mapped !== undefined) {
      score += mapped;
      factors++;
    }
  }

  if (complications?.neuropathyPresent != null) {
    score += complications.neuropathyPresent ? 60 : 5;
    factors++;
  }

  const missedFoot = records.filter((r) => r.footExam === 'missed' || r.footExam === 'overdue').length;
  if (missedFoot > 0) {
    score += Math.min(missedFoot * 5, 30);
    factors++;
  }

  if (factors === 0) return null;
  return clamp(Math.round(score / factors));
}

function calcOverallRisk(scores) {
  const weights = {
    glycaemic: 0.30,
    cardiovascular: 0.25,
    renal: 0.20,
    retinal: 0.15,
    podiatric: 0.10,
  };

  let weightedSum = 0;
  let totalWeight = 0;
  for (const [key, w] of Object.entries(weights)) {
    if (scores[key] != null) {
      weightedSum += scores[key] * w;
      totalWeight += w;
    }
  }

  if (totalWeight === 0) return null;
  return clamp(Math.round(weightedSum / totalWeight));
}

function riskLabel(score) {
  if (score == null) return 'insufficient data';
  if (score <= 20) return 'low';
  if (score <= 40) return 'moderate-low';
  if (score <= 60) return 'moderate';
  if (score <= 80) return 'high';
  return 'very high';
}

async function getAiRiskScore(patientId) {
  const [records, complications] = await Promise.all([
    prisma.diabetesRecord.findMany({
      where: { patientId },
      orderBy: { recordedAt: 'desc' },
      take: 10,
    }),
    prisma.diabetesComplications.findFirst({
      where: { patientId },
      orderBy: { recordedAt: 'desc' },
    }),
  ]);

  const glycaemic = calcGlycaemicRisk(records);
  const cardiovascular = calcCardiovascularRisk(records, complications);
  const renal = calcRenalRisk(complications);
  const retinal = calcRetinalRisk(complications, records);
  const podiatric = calcPodiatricRisk(complications, records);

  const scores = { glycaemic, cardiovascular, renal, retinal, podiatric };
  const overall = calcOverallRisk(scores);

  return {
    scores: {
      glycaemic: { score: glycaemic, label: riskLabel(glycaemic) },
      cardiovascular: { score: cardiovascular, label: riskLabel(cardiovascular) },
      renal: { score: renal, label: riskLabel(renal) },
      retinal: { score: retinal, label: riskLabel(retinal) },
      podiatric: { score: podiatric, label: riskLabel(podiatric) },
    },
    overall: { score: overall, label: riskLabel(overall) },
    basedOnRecords: records.length,
    calculatedAt: new Date().toISOString(),
    note: 'Scores are 0-100. This is a decision-support tool; consult a clinician for diagnosis.',
  };
}

async function getSummary(patientId) {
  const [records, latest] = await Promise.all([
    prisma.diabetesRecord.findMany({
      where: { patientId },
      orderBy: { recordedAt: 'desc' },
      take: 30,
    }),
    prisma.diabetesRecord.findFirst({
      where: { patientId },
      orderBy: { recordedAt: 'desc' },
    }),
  ]);

  if (records.length === 0) {
    return { message: 'No diabetes records found', totalRecords: 0 };
  }

  const hba1cValues = records.filter((r) => r.hba1c != null).map((r) => r.hba1c);
  const fbsValues = records.filter((r) => r.fastingBS != null).map((r) => r.fastingBS);
  const ppbsValues = records.filter((r) => r.ppbs != null).map((r) => r.ppbs);
  const weightValues = records.filter((r) => r.weight != null).map((r) => r.weight);

  const avg = (arr) =>
    arr.length ? parseFloat((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)) : null;

  return {
    totalRecords: records.length,
    latestRecord: latest,
    averages: {
      hba1c: avg(hba1cValues),
      fastingBS: avg(fbsValues),
      ppbs: avg(ppbsValues),
      weight: avg(weightValues),
    },
    latestHba1c: hba1cValues[0] || null,
    latestFastingBS: fbsValues[0] || null,
    hba1cTrend: hba1cValues.length >= 2 ? (hba1cValues[0] - hba1cValues[1]).toFixed(2) : null,
    adherenceRate: records.length
      ? parseFloat(
          (
            (records.filter((r) => r.medicationAdherence?.toLowerCase() === 'adherent').length /
              records.length) *
            100
          ).toFixed(1)
        )
      : null,
    period: {
      from: records[records.length - 1]?.recordedAt,
      to: records[0]?.recordedAt,
    },
  };
}

module.exports = {
  getRecords,
  getRecord,
  addRecord,
  updateRecord,
  getComplications,
  addComplications,
  getAiRiskScore,
  getSummary,
};
