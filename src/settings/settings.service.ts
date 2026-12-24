import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { SettingsDto } from './settings.dto.js';
import { Settings } from './settings.schema.js';

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(Settings.name) private readonly model: Model<Settings>,
  ) {}

  async get(): Promise<SettingsDto> {
    // Until an admin saves settings there is no document, so a new one supplies the defaults.
    const { registrationOpen, maxUploadMb, maxProjectsPerPhoto, disclaimer } =
      (await this.model.findById('app')) ?? new this.model();
    return { registrationOpen, maxUploadMb, maxProjectsPerPhoto, disclaimer };
  }

  async update(dto: SettingsDto): Promise<SettingsDto> {
    await this.model.findByIdAndUpdate('app', { ...dto }, { upsert: true });
    return this.get();
  }
}
