import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SendMessageCommand, SQSClient } from '@aws-sdk/client-sqs';
import {
  SqsConfigurationMissingException,
  SqsPublishException,
} from './common/sqs.exceptions';
import { EmailQueueMessage, SendMailQueueParams } from './common/sqs.interface';

@Injectable()
export class SqsService implements OnModuleDestroy {
  private readonly logger = new Logger(SqsService.name);
  private client?: SQSClient;

  constructor(private readonly configService: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(
      this.configService.get<string>('aws.region') &&
      this.configService.get<string>('aws.sqsEmailQueueUrl'),
    );
  }

  async sendMail(params: SendMailQueueParams): Promise<{ messageId?: string }> {
    if (!this.isConfigured()) {
      throw new SqsConfigurationMissingException();
    }

    const senderName = params.senderName || 'Portfolio Admin';
    const payload: EmailQueueMessage = {
      type: params.type,
      senderName,
      to: params.to.trim(),
      subject: params.subject,
      html: params.html,
      meta: {
        source: 'Portfolio Admin',
        project: 'PORTFOLIO_ADMIN',
        senderName,
        requestId: params.requestId,
        userId: params.userId,
      },
    };

    const queueUrl = this.configService.getOrThrow<string>(
      'aws.sqsEmailQueueUrl',
    );
    const command = new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageBody: JSON.stringify(payload),
    });

    this.logger.log(
      `SQS request before send: ${JSON.stringify({
        queueUrl,
        type: payload.type,
        to: payload.to,
        subject: payload.subject,
        requestId: payload.meta.requestId,
        userId: payload.meta.userId,
        htmlLength: payload.html.length,
      })}`,
    );

    try {
      const response = await this.getClient().send(command);
      this.logger.log(
        `SQS response after send: ${JSON.stringify({
          messageId: response.MessageId,
          md5OfMessageBody: response.MD5OfMessageBody,
          sequenceNumber: response.SequenceNumber,
          metadata: response.$metadata,
        })}`,
      );
      return { messageId: response.MessageId };
    } catch (error) {
      this.logger.error(
        `SQS send failed: ${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new SqsPublishException();
    }
  }

  onModuleDestroy(): void {
    this.client?.destroy();
  }

  private getClient(): SQSClient {
    if (!this.client) {
      const accessKeyId = this.configService.get<string>('aws.accessKeyId');
      const secretAccessKey = this.configService.get<string>(
        'aws.secretAccessKey',
      );
      this.client = new SQSClient({
        region: this.configService.getOrThrow<string>('aws.region'),
        ...(accessKeyId && secretAccessKey
          ? { credentials: { accessKeyId, secretAccessKey } }
          : {}),
      });
    }
    return this.client;
  }
}
