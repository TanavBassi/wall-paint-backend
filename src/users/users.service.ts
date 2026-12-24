import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { UpdateUserDto, UserDto } from './user.dto.js';
import { User, type UserDocument } from './user.schema.js';

type FavoriteList = 'favoriteColors' | 'favoritePatterns';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  findById(id: string): Promise<UserDocument | null> {
    return this.users.findById(id).exec();
  }

  findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.users.findOne({ email }).select('+passwordHash').exec();
  }

  create(
    data: Pick<User, 'name' | 'email' | 'passwordHash'> & Partial<User>,
  ): Promise<UserDocument> {
    return this.users.create(data);
  }

  async setFavorite(
    user: UserDocument,
    list: FavoriteList,
    item: Types.ObjectId,
    wanted: boolean,
  ): Promise<UserDto> {
    // $addToSet never adds the same item twice, and $pull ignores items that are not there.
    const change = wanted
      ? { $addToSet: { [list]: item } }
      : { $pull: { [list]: item } };
    const updated = await this.users
      .findByIdAndUpdate(user._id, change, { returnDocument: 'after' })
      .orFail();
    return UserDto.from(updated);
  }

  async update(
    admin: UserDocument,
    id: Types.ObjectId,
    dto: UpdateUserDto,
  ): Promise<UserDto> {
    if (admin._id.equals(id))
      throw new BadRequestException('You cannot change your own access.');
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException('User not found.');
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.active !== undefined) user.active = dto.active;
    return UserDto.from(await user.save());
  }
}
