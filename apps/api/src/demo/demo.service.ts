import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { applyScenario, isScenarioId, type Order } from '@gector/shared';
import type { Env } from '../config/env';

@Injectable()
export class DemoService {
  private readonly enabled: boolean;

  constructor(config: ConfigService<Env, true>) {
    this.enabled = config.get('DEMO_MODE', { infer: true });
  }

  // Накладывает сценарий на копию заявки; БД не затрагивается. Вне демо-режима параметр игнорируется
  apply(order: Order, scenario: unknown): Order {
    if (!this.enabled || scenario === undefined) return order;
    if (!isScenarioId(scenario)) {
      throw new BadRequestException({ code: 'UNKNOWN_SCENARIO', message: 'Неизвестный сценарий' });
    }
    return applyScenario(order, scenario);
  }
}
