// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-expect-error
import { IsOptional, IsString } from 'class-validator';

export class ChatDto {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @IsString()
  message: string;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @IsOptional()
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @IsString()
  sessionId?: string; // for conversation memory later
}
