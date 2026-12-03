package com.bsche.banksync

import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.service.notification.NotificationListenerService

/**
 * On device boot, asks the system to rebind [BankNotificationListenerService].
 * Pending transactions are flushed once `onListenerConnected` fires.
 */
class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action != Intent.ACTION_BOOT_COMPLETED &&
            action != "android.intent.action.QUICKBOOT_POWERON" &&
            action != "com.htc.intent.action.QUICKBOOT_POWERON"
        ) {
            return
        }

        runCatching {
            NotificationListenerService.requestRebind(
                ComponentName(context, BankNotificationListenerService::class.java)
            )
        }
    }
}
