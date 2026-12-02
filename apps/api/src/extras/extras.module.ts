import { Module } from '@nestjs/common';
import { ExtrasController } from './extras.controller';
import { ExtrasService } from './extras.service';
import { PhotoController, PhotoPubliqueController } from './photo.controller';
import { PostulerController } from './postuler.controller';

@Module({
  controllers: [ExtrasController, PostulerController, PhotoController, PhotoPubliqueController],
  providers: [ExtrasService],
})
export class ExtrasModule {}