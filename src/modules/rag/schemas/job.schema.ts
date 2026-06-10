import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type JobDocument = Job & Document;

@Schema({ collection: 'jobs' })
export class Job {
  @Prop()
  title: string;

  @Prop()
  description: string;

  @Prop({ type: Types.ObjectId, ref: 'Company' })
  company: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Skill' }] })
  skills: Types.ObjectId[];

  @Prop()
  location: string;

  @Prop()
  isRemote: boolean;

  @Prop()
  type: string;

  @Prop()
  experienceLevel: string;

  @Prop()
  salaryMin: number;

  @Prop()
  salaryMax: number;

  @Prop()
  salaryCurrency: string;

  @Prop()
  applyUrl: string;

  @Prop()
  isActive: boolean;
}

export const JobSchema = SchemaFactory.createForClass(Job);
