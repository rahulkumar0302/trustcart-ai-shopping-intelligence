import { WishlistItem } from '../models/WishlistItem.js';
import { Notification } from '../models/Notification.js';
import { sendEmail } from './emailService.js';
import { formatCurrency } from '../utils/currency.js';

/**
 * Evaluates wishlist items watching a product and emits in-app (and optional email) alerts
 * whenever currentPrice <= targetPrice and we haven't already alerted at this price or lower.
 */
export async function evaluatePriceAlertsForProduct(product) {
  const watchers = await WishlistItem.find({
    product: product._id,
    notifyOnDrop: true,
    targetPrice: { $gte: product.currentPrice },
  }).populate('user');

  let triggeredCount = 0;

  for (const item of watchers) {
    if (
      item.lastNotifiedPrice !== undefined &&
      item.lastNotifiedPrice <= product.currentPrice
    ) {
      continue;
    }

    const user = item.user;
    if (!user || !user.isActive) continue;

    const title = `Price Drop Alert: ${product.name}`;
    const currencyCode = product.currency || 'INR';
    const currentFormatted = formatCurrency(product.currentPrice, currencyCode);
    const targetFormatted = formatCurrency(item.targetPrice, currencyCode);
    const message = `${product.name} is now ${currentFormatted} (at or below your target price of ${targetFormatted}).`;

    let emailResult = { sent: false, status: 'user_disabled' };
    if (user.preferences?.emailNotifications !== false) {
      emailResult = await sendEmail({
        to: user.email,
        subject: title,
        text: `${message}\nView product: /products/${product._id}`,
        html: `<p>${message}</p>`,
      });
    }

    await Notification.create({
      user: user._id,
      type: 'price_drop',
      title,
      message,
      link: `/products/${product._id}`,
      emailSent: emailResult.sent,
      emailStatus: emailResult.status,
      metadata: {
        productId: product._id.toString(),
        currentPrice: product.currentPrice,
        targetPrice: item.targetPrice,
        dataSource: product.dataSource,
      },
    });

    item.lastNotifiedPrice = product.currentPrice;
    await item.save();
    triggeredCount += 1;
  }

  return triggeredCount;
}
