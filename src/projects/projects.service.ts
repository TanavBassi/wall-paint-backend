import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';
import { ActivityService } from '../activity/activity.service.js';
import { PhotosService } from '../photos/photos.service.js';
import { SettingsService } from '../settings/settings.service.js';
import {
  type AdminProjectPageDto,
  type CreateProjectDto,
  type ProjectDto,
  type ProjectSummaryDto,
  type SaveProjectDto,
  toProjectDto,
  toProjectSummary,
} from './project.dto.js';
import { Project, type ProjectDocument } from './project.schema.js';

const PAGE_SIZE = 24;

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name) private readonly projects: Model<Project>,
    private readonly photos: PhotosService,
    private readonly settings: SettingsService,
    private readonly activity: ActivityService,
  ) {}

  async list(owner: Types.ObjectId): Promise<ProjectSummaryDto[]> {
    const projects = await this.projects
      .find({ owner })
      .select('-walls.steps')
      .sort({ updatedAt: -1 });
    return projects.map(toProjectSummary);
  }

  async get(owner: Types.ObjectId, id: Types.ObjectId): Promise<ProjectDto> {
    return toProjectDto(await this.own(owner, id));
  }

  async create(
    owner: Types.ObjectId,
    { photoId, ...data }: CreateProjectDto,
  ): Promise<ProjectDto> {
    const photo = await this.photos.own(owner, new Types.ObjectId(photoId));
    const { maxProjectsPerPhoto } = await this.settings.get();
    if (
      (await this.projects.countDocuments({ photo: photo._id })) >=
      maxProjectsPerPhoto
    ) {
      throw new ConflictException(
        `You can keep up to ${maxProjectsPerPhoto} designs for one photo. Delete one first.`,
      );
    }
    const project = await this.projects.create({
      ...data,
      owner,
      photo: photo._id,
    });
    await this.activity.log(owner, 'project_saved', project.name);
    return toProjectDto(project);
  }

  async update(
    owner: Types.ObjectId,
    id: Types.ObjectId,
    dto: SaveProjectDto,
  ): Promise<ProjectDto> {
    const project = await this.own(owner, id);
    project.set({ name: dto.name, walls: dto.walls, thumbnail: dto.thumbnail });
    await project.save();
    await this.activity.log(owner, 'project_updated', project.name);
    return toProjectDto(project);
  }

  async remove(owner: Types.ObjectId, id: Types.ObjectId): Promise<void> {
    const project = await this.own(owner, id);
    await project.deleteOne();
    await this.activity.log(owner, 'project_deleted', project.name);
  }

  async pageForAdmin(page: number): Promise<AdminProjectPageDto> {
    const [items, total] = await Promise.all([
      this.projects
        .find()
        .select('-walls.steps')
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .populate<{
          owner: { _id: Types.ObjectId; name: string; email: string } | null;
        }>('owner', 'name email'),
      this.projects.countDocuments(),
    ]);
    return {
      items: items.map((p) => ({
        ...toProjectSummary(p),
        owner: p.owner && {
          id: p.owner._id.toString(),
          name: p.owner.name,
          email: p.owner.email,
        },
      })),
      total,
      page,
      pageSize: PAGE_SIZE,
    };
  }

  async removeAsAdmin(id: Types.ObjectId): Promise<void> {
    if (!(await this.projects.findByIdAndDelete(id)))
      throw new NotFoundException('Design not found.');
  }

  /** Searching by owner as well means nobody can open someone else's design by guessing its id. */
  private async own(
    owner: Types.ObjectId,
    id: Types.ObjectId,
  ): Promise<ProjectDocument> {
    const project = await this.projects.findOne({ _id: id, owner });
    if (!project) throw new NotFoundException('Design not found.');
    return project;
  }
}
