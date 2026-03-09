import assert from "node:assert/strict";
import test from "node:test";
import { BurnoutRisk } from "@prisma/client";
import { buildRiskAssessment } from "./risk-engine";

test("buildRiskAssessment returns critical risk for severe strain and support request", () => {
  const assessment = buildRiskAssessment({
    stressLevel: 5,
    moodLevel: 1,
    workloadLevel: 5,
    sleepHours: 4,
    workLifeBalanceRating: 1,
    jobSatisfaction: 1,
    supportNeeded: true
  });

  assert.equal(assessment.burnoutRisk, BurnoutRisk.CRITICAL);
  assert.ok(assessment.wellbeingScore >= 0 && assessment.wellbeingScore <= 100);
  assert.match(assessment.summary, /Immediate support/i);
});

test("buildRiskAssessment returns low risk for stable positive signals", () => {
  const assessment = buildRiskAssessment({
    stressLevel: 1,
    moodLevel: 5,
    workloadLevel: 2,
    sleepHours: 8,
    workLifeBalanceRating: 5,
    jobSatisfaction: 5,
    supportNeeded: false
  });

  assert.equal(assessment.burnoutRisk, BurnoutRisk.LOW);
  assert.ok(assessment.wellbeingScore > 70);
});
