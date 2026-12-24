import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { ColorDto, type SaveColorDto } from './color.dto.js';
import { Color, type ColorDocument } from './color.schema.js';

@Injectable()
export class ColorsService {
  constructor(@InjectModel(Color.name) private readonly colors: Model<Color>) {}

  async list(filter: { active?: boolean } = {}): Promise<ColorDto[]> {
    return (await this.colors.find(filter).sort({ name: 1 })).map((c) =>
      ColorDto.from(c),
    );
  }

  async getVisible(id: Types.ObjectId): Promise<ColorDocument> {
    const color = await this.colors.findOne({ _id: id, active: true });
    if (!color) throw new NotFoundException('Colour not found.');
    return color;
  }

  async create(dto: SaveColorDto): Promise<ColorDto> {
    return ColorDto.from(await this.colors.create({ ...dto }));
  }

  async update(id: Types.ObjectId, dto: SaveColorDto): Promise<ColorDto> {
    const color = await this.colors.findByIdAndUpdate(
      id,
      { ...dto },
      { returnDocument: 'after', runValidators: true },
    );
    if (!color) throw new NotFoundException('Colour not found.');
    return ColorDto.from(color);
  }

  /** Saved projects keep the colour's HEX code themselves, so deleting a colour never changes them. */
  async remove(id: Types.ObjectId): Promise<void> {
    if (!(await this.colors.findByIdAndDelete(id)))
      throw new NotFoundException('Colour not found.');
  }
}
