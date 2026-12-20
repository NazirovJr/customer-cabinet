import { Module } from '@nestjs/common';
import { DemoModule } from '../demo/demo.module';
import { OrderAccessGuard } from './order-access.guard';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [DemoModule],
  controllers: [OrdersController],
  providers: [OrdersService, OrderAccessGuard],
  exports: [OrdersService],
})
export class OrdersModule {}
