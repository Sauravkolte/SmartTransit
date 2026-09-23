package com.smarttransit.notification.provider;

import com.smarttransit.notification.model.PushMessage;
import com.smarttransit.notification.model.PushResult;

import java.util.List;

public interface PushNotificationProvider {

    PushResult sendToToken(PushMessage message);

    PushResult sendToTopic(String topic, PushMessage message);

    List<PushResult> sendMulticast(List<String> tokens, PushMessage message);

    String getProviderName();
}
