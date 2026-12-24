import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { readImageInfo } from '../common/image-info.js';
import { Project } from '../projects/project.schema.js';
import { StorageService } from '../storage/storage.service.js';
import { PatternDto, type SavePatternDto } from './pattern.dto.js';
import { Pattern, type PatternDocument } from './pattern.schema.js';

@Injectable()
export class PatternsService {
  constructor(
    @InjectModel(Pattern.name) private readonly patterns: Model<Pattern>,
    @InjectModel(Project.name) private readonly projects: Model<Project>,
    private readonly storage: StorageService,
  ) {}

  /** What users can pick. An "image" pattern without its picture yet is left out. */
  async listVisible(): Promise<PatternDto[]> {
    const visible = {
      active: true,
      $or: [
        { shape: { $ne: 'image' as const } },
        { imageKey: { $exists: true } },
      ],
    };
    return (await this.patterns.find(visible).sort({ name: 1 })).map((p) =>
      PatternDto.from(p),
    );
  }

  async listAll(): Promise<PatternDto[]> {
    return (await this.patterns.find().sort({ name: 1 })).map((p) =>
      PatternDto.from(p),
    );
  }

  async getVisible(id: Types.ObjectId): Promise<PatternDocument> {
    const pattern = await this.patterns.findOne({ _id: id, active: true });
    if (!pattern) throw new NotFoundException('Pattern not found.');
    return pattern;
  }

  async create(dto: SavePatternDto): Promise<PatternDto> {
    return PatternDto.from(await this.patterns.create({ ...dto }));
  }

  async update(id: Types.ObjectId, dto: SavePatternDto): Promise<PatternDto> {
    const pattern = await this.patterns.findByIdAndUpdate(
      id,
      { ...dto },
      { returnDocument: 'after', runValidators: true },
    );
    if (!pattern) throw new NotFoundException('Pattern not found.');
    return PatternDto.from(pattern);
  }

  async remove(id: Types.ObjectId): Promise<void> {
    const pattern = await this.get(id);
    if (
      pattern.shape === 'image' &&
      (await this.projects.exists({ 'walls.paint.patternId': id }))
    ) {
      throw new ConflictException(
        'Saved projects use this picture. Hide the pattern instead of deleting it.',
      );
    }
    await pattern.deleteOne();
    if (pattern.imageKey) await this.storage.remove(pattern.imageKey);
  }

  async setImage(id: Types.ObjectId, file: Buffer): Promise<PatternDto> {
    const pattern = await this.get(id);
    if (pattern.shape !== 'image')
      throw new BadRequestException(
        'Only patterns with the shape "image" have a picture.',
      );
    const info = readImageInfo(file);
    if (!info)
      throw new UnsupportedMediaTypeException(
        'Only JPG and PNG pictures are supported.',
      );

    const oldKey = pattern.imageKey;
    const key = `patterns/${randomUUID()}.${info.extension}`;
    await this.storage.save(key, file);
    pattern.imageKey = key;
    pattern.imageMimeType = info.mimeType;
    await pattern.save();
    if (oldKey) await this.storage.remove(oldKey);
    return PatternDto.from(pattern);
  }

  async openImage(id: Types.ObjectId) {
    const { imageKey, imageMimeType } = await this.get(id);
    if (!imageKey) throw new NotFoundException('This pattern has no picture.');
    return {
      stream: await this.storage.open(imageKey),
      mimeType: imageMimeType,
    };
  }

  private async get(id: Types.ObjectId): Promise<PatternDocument> {
    const pattern = await this.patterns.findById(id);
    if (!pattern) throw new NotFoundException('Pattern not found.');
    return pattern;
  }
}
