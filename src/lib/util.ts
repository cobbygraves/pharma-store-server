import { Logger } from '@nestjs/common';
import { Expo, ExpoPushTicket } from 'expo-server-sdk';

// NestJS Logger instance
export const logger = new Logger('Utilities');

/**
 * Generate a 6-digit OTP code
 */
export function generateOtp(): number {
  return Math.floor(100000 + Math.random() * 900000);
}

export async function sendPushNotification(
  pushTokens: string[],
  messageTitle: string,
  messageBody: string,
  data?: any,
) {
  // First, check if it's a valid token
  const { Expo } = await import('expo-server-sdk');
  const expo = new Expo();

  const validTokens = pushTokens.filter((token) => Expo.isExpoPushToken(token));

  let messages: {
    to: string;
    sound: 'default';
    title: string;
    body: string;
    data: any;
  }[] = [];

  validTokens.forEach((token) => {
    messages.push({
      to: token,
      sound: 'default',
      title: messageTitle,
      body: messageBody,
      data: data ?? {},
    });
  });

  const chunks = expo.chunkPushNotifications(messages);
  let tickets: ExpoPushTicket[] = [];
  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      console.log('result of sending push messages to Expo:', ticketChunk);
      tickets.push(...ticketChunk);
      // NOTE: If a ticket contains an error code in ticket.details.error, you
      // must handle it appropriately. The error codes are listed in the Expo
      // documentation:
      // https://docs.expo.io/push-notifications/sending-notifications/#individual-errors
    } catch (error) {
      console.error(error);
    }
  }

  // NOTE: Not all tickets have IDs; for example, tickets for notifications
  // that could not be enqueued will have error information and no receipt ID.
  const receiptIds = tickets
    .filter((ticket) => ticket.status === 'ok')
    .map((ticket) => ticket.id);

  const receiptIdChunks = expo.chunkPushNotificationReceiptIds(receiptIds);

  // Like sending notifications, there are different strategies you could use
  // to retrieve batches of receipts from the Expo service.
  for (let chunk of receiptIdChunks) {
    try {
      const receipts = await expo.getPushNotificationReceiptsAsync(chunk);
      console.log({ chunk, receipts });

      // The receipts specify whether Apple or Google successfully received the
      // notification and information about an error, if one occurred.
      const failedReceipts = Object.values(receipts).filter(
        (receipt) => receipt.status !== 'ok',
      );

      failedReceipts.forEach(({ message, details }) => {
        console.error(`There was an error sending a notification: ${message}`);
        if (details && details.error) {
          // The error codes are listed in the Expo documentation:
          // https://docs.expo.io/push-notifications/sending-notifications/#individual-errors
          // You must handle the errors appropriately.
          console.error(`The error code is ${details.error}`);
        }
      });
    } catch (error) {
      console.error(error);
    }
  }
}
