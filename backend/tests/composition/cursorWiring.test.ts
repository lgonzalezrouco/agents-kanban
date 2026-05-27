import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CursorPlanRunner } from '@/infrastructure/runners/CursorPlanRunner.js';
import { CursorImplementRunner } from '@/infrastructure/runners/CursorImplementRunner.js';
import { FakePlanRunner } from '@/infrastructure/runners/fakes/FakePlanRunner.js';
import { FakeImplementRunner } from '@/infrastructure/runners/fakes/FakeImplementRunner.js';
import { Plan } from '@/model/plan/Plan.js';
import type { PlanService } from '@/model/plan/PlanService.js';
import type { ImplementService } from '@/model/implement/ImplementService.js';

const mainSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../src/main.ts'),
  'utf-8',
);

describe('production cursor wiring', () => {
  it('wires CursorPlanRunner in main.ts', () => {
    expect(mainSource).toContain('new CursorPlanRunner');
    expect(mainSource).not.toContain('new FakePlanRunner');
  });

  it('wires CursorImplementRunner in main.ts', () => {
    expect(mainSource).toContain('new CursorImplementRunner');
    expect(mainSource).not.toContain('new FakeImplementRunner');
  });

  it('registers cancel hook that disposes cursor sessions', () => {
    expect(mainSource).toContain('cursorSessions.cancel');
    expect(mainSource).toContain('cursorSessions.dispose');
  });

  it('runner classes are distinct from fake runners', () => {
    const planService: PlanService = { producePlan: async () => new Plan('x', new Date()) };
    const implementService: ImplementService = { implementPlan: async () => null as never };
    expect(new CursorPlanRunner(planService)).not.toBeInstanceOf(FakePlanRunner);
    expect(new CursorImplementRunner(implementService)).not.toBeInstanceOf(FakeImplementRunner);
  });
});
