package com.smarttransit.notification.provider;

import com.smarttransit.notification.model.SmsMessage;
import com.smarttransit.notification.model.SmsResult;

public interface SmsProvider {

    SmsResult sendSms(SmsMessage message);

    String getProviderName();
}
