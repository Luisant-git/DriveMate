import axios from 'axios';

export const customerLoginOtp = async (req, res) => {
  const startTime = Date.now();
  const logData = {
    timestamp: new Date().toISOString(),
    phone: req.body.phone,
    templateName: 'customer_login_otp1'
  };

  try {
    const { phone, otp } = req.body;

    console.log(`[WhatsApp] Starting customer OTP send:`, logData);

    if (!phone || !otp) {
      console.log(`[WhatsApp] ERROR - Missing required fields:`, { phone: !!phone, otp: !!otp });
      return res.status(400).json({ 
        success: false, 
        error: 'Phone number and OTP are required' 
      });
    }

    // WhatsApp Business API configuration
    const whatsappConfig = {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      apiUrl: `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    };

    // Format phone number
    let formattedPhone = phone.replace(/\D/g, '');
    if (!formattedPhone.startsWith('91')) {
      formattedPhone = '91' + formattedPhone;
    }

    console.log(`[WhatsApp] Formatted phone: ${phone} -> ${formattedPhone}`);

    // Template message payload for customer OTP (authentication template with copy code)
    const messagePayload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'template',
      template: {
        name: 'customer_login_otp1',
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: otp }
            ]
          },
          {
            type: 'button',
            sub_type: 'url',
            index: '0',
            parameters: [
              { type: 'text', text: otp }
            ]
          }
        ]
      }
    };

    console.log(`[WhatsApp] Sending customer OTP to Meta API:`, {
      url: whatsappConfig.apiUrl,
      to: formattedPhone,
      template: 'customer_login_otp1',
      payload: JSON.stringify(messagePayload, null, 2)
    });

    // Send WhatsApp message
    const response = await axios.post(whatsappConfig.apiUrl, messagePayload, {
      headers: {
        'Authorization': `Bearer ${whatsappConfig.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const duration = Date.now() - startTime;
    const successLog = {
      ...logData,
      status: 'SUCCESS',
      messageId: response.data.messages?.[0]?.id,
      duration: `${duration}ms`,
      formattedPhone
    };

    console.log(`[WhatsApp] CUSTOMER OTP SUCCESS:`, successLog);

    
    if (response.data.messages?.[0]?.id) {
      logTemplateToCRM(
        whatsappConfig,
        formattedPhone,
        response.data.messages[0].id,
        logData.templateName,
        'N/A',
        `Template ${logData.templateName} sent`,
        [otp],
        [{ type: 'COPY_CODE', text: 'Copy code', value: otp }]
      ).catch(e => console.error('[CRM Logging Error]', e));
    }
    res.json({ 
      success: true, 
      message: 'WhatsApp OTP sent successfully',
      messageId: response.data.messages?.[0]?.id 
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorLog = {
      ...logData,
      status: 'ERROR',
      error: error.response?.data || error.message,
      duration: `${duration}ms`
    };

    console.error(`[WhatsApp] CUSTOMER OTP ERROR:`, errorLog);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send WhatsApp OTP',
      details: error.response?.data?.error?.message || error.message
    });
  }
};

export const customerDriverAssigned = async (req, res) => {
  const startTime = Date.now();
  const logData = {
    timestamp: new Date().toISOString(),
    phone: req.body.phone,
    templateName: req.body.templateName,
    bookingDetails: req.body.parameters
  };

  try {
    const { phone, templateName, parameters } = req.body;

    console.log(`[WhatsApp] Starting customer notification template send:`, logData);

    if (!phone || !templateName) {
      console.log(`[WhatsApp] ERROR - Missing required fields:`, { phone: !!phone, templateName: !!templateName });
      return res.status(400).json({ 
        success: false, 
        error: 'Phone number and template name are required' 
      });
    }

    // WhatsApp Business API configuration
    const whatsappConfig = {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      apiUrl: `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    };

    // Format phone number
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('91')) {
      formattedPhone = formattedPhone;
    } else {
      formattedPhone = '91' + formattedPhone;
    }

    console.log(`[WhatsApp] Formatted phone: ${phone} -> ${formattedPhone}`);

    // Template message payload for customer notification (4 parameters)
    const messagePayload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: parameters.customerName },
              { type: 'text', text: parameters.pickupTime },
              { type: 'text', text: parameters.driverName },
              { type: 'text', text: parameters.driverMobile },
              { type: 'text', text: parameters.bookingType }
            ]
          }
        ]
      }
    };

    console.log(`[WhatsApp] Sending customer notification to Meta API:`, {
      url: whatsappConfig.apiUrl,
      to: formattedPhone,
      template: templateName
    });

    // Send WhatsApp message
    const response = await axios.post(whatsappConfig.apiUrl, messagePayload, {
      headers: {
        'Authorization': `Bearer ${whatsappConfig.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const duration = Date.now() - startTime;
    const successLog = {
      ...logData,
      status: 'SUCCESS',
      messageId: response.data.messages?.[0]?.id,
      duration: `${duration}ms`,
      formattedPhone
    };

    console.log(`[WhatsApp] CUSTOMER NOTIFICATION SUCCESS:`, successLog);

    
    if (response.data.messages?.[0]?.id) {
      logTemplateToCRM(
        whatsappConfig,
        formattedPhone,
        response.data.messages[0].id,
        logData.templateName,
        'N/A',
        `Template ${logData.templateName} sent`,
        [parameters.customerName, parameters.pickupTime, parameters.driverName, parameters.driverMobile, parameters.bookingType]
      ).catch(e => console.error('[CRM Logging Error]', e));
    }
    res.json({ 
      success: true, 
      message: 'WhatsApp customer notification sent successfully',
      messageId: response.data.messages?.[0]?.id 
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorLog = {
      ...logData,
      status: 'ERROR',
      error: error.response?.data || error.message,
      duration: `${duration}ms`
    };

    console.error(`[WhatsApp] CUSTOMER NOTIFICATION ERROR:`, errorLog);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send WhatsApp customer notification',
      details: error.response?.data?.error?.message || error.message
    });
  }
};

export const driverBookingConfirmation = async (req, res) => {
  const startTime = Date.now();
  const logData = {
    timestamp: new Date().toISOString(),
    phone: req.body.phone,
    templateName: req.body.templateName,
    bookingDetails: req.body.parameters
  };

  try {
    const { phone, templateName, parameters } = req.body;

    console.log(`[WhatsApp] Starting confirmation template send:`, logData);

    if (!phone || !templateName) {
      console.log(`[WhatsApp] ERROR - Missing required fields:`, { phone: !!phone, templateName: !!templateName });
      return res.status(400).json({ 
        success: false, 
        error: 'Phone number and template name are required' 
      });
    }

    // WhatsApp Business API configuration
    const whatsappConfig = {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      apiUrl: `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    };

    // Format phone number
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('91')) {
      formattedPhone = formattedPhone;
    } else {
      formattedPhone = '91' + formattedPhone;
    }

    console.log(`[WhatsApp] Formatted phone: ${phone} -> ${formattedPhone}`);

    // Template message payload for confirmation (6 parameters)
    const messagePayload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: parameters.bookingType },
              { type: 'text', text: parameters.fareAmount },
              { type: 'text', text: parameters.pickup },
              { type: 'text', text: parameters.destination },
              { type: 'text', text: parameters.pickupTime },
              { type: 'text', text: parameters.customerContact }
            ]
          }
        ]
      }
    };

    console.log(`[WhatsApp] Sending confirmation to Meta API:`, {
      url: whatsappConfig.apiUrl,
      to: formattedPhone,
      template: templateName
    });

    // Send WhatsApp message
    const response = await axios.post(whatsappConfig.apiUrl, messagePayload, {
      headers: {
        'Authorization': `Bearer ${whatsappConfig.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const duration = Date.now() - startTime;
    const successLog = {
      ...logData,
      status: 'SUCCESS',
      messageId: response.data.messages?.[0]?.id,
      duration: `${duration}ms`,
      formattedPhone
    };

    console.log(`[WhatsApp] CONFIRMATION SUCCESS:`, successLog);

    
    if (response.data.messages?.[0]?.id) {
      logTemplateToCRM(
        whatsappConfig,
        formattedPhone,
        response.data.messages[0].id,
        logData.templateName,
        'N/A',
        `Template ${logData.templateName} sent`,
        [parameters.bookingType, parameters.fareAmount, parameters.pickup, parameters.destination, parameters.pickupTime, parameters.customerContact]
      ).catch(e => console.error('[CRM Logging Error]', e));
    }
    res.json({ 
      success: true, 
      message: 'WhatsApp confirmation template sent successfully',
      messageId: response.data.messages?.[0]?.id 
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorLog = {
      ...logData,
      status: 'ERROR',
      error: error.response?.data || error.message,
      duration: `${duration}ms`
    };

    console.error(`[WhatsApp] CONFIRMATION ERROR:`, errorLog);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send WhatsApp confirmation template',
      details: error.response?.data?.error?.message || error.message
    });
  }
};

export const driverBookingAssignment = async (req, res) => {
  const startTime = Date.now();
  const logData = {
    timestamp: new Date().toISOString(),
    phone: req.body.phone,
    templateName: req.body.templateName,
    bookingDetails: req.body.parameters
  };

  try {
    const { phone, templateName, parameters } = req.body;

    console.log(`[WhatsApp] Starting template send:`, logData);

    if (!phone || !templateName) {
      console.log(`[WhatsApp] ERROR - Missing required fields:`, { phone: !!phone, templateName: !!templateName });
      return res.status(400).json({ 
        success: false, 
        error: 'Phone number and template name are required' 
      });
    }

    // WhatsApp Business API configuration
    const whatsappConfig = {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      apiUrl: `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    };

    // Format phone number (remove +91 if present, ensure it starts with 91)
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('91')) {
      formattedPhone = formattedPhone;
    } else {
      formattedPhone = '91' + formattedPhone;
    }

    console.log(`[WhatsApp] Formatted phone: ${phone} -> ${formattedPhone}`);

    // Template message payload
    const messagePayload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: parameters.bookingType },
              { type: 'text', text: parameters.fareAmount },
              { type: 'text', text: parameters.pickup },
              { type: 'text', text: parameters.destination },
              { type: 'text', text: parameters.tripTime }
            ]
          }
        ]
      }
    };

    console.log(`[WhatsApp] Sending to Meta API:`, {
      url: whatsappConfig.apiUrl,
      to: formattedPhone,
      template: templateName
    });

    // Send WhatsApp message
    const response = await axios.post(whatsappConfig.apiUrl, messagePayload, {
      headers: {
        'Authorization': `Bearer ${whatsappConfig.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const duration = Date.now() - startTime;
    const successLog = {
      ...logData,
      status: 'SUCCESS',
      messageId: response.data.messages?.[0]?.id,
      duration: `${duration}ms`,
      formattedPhone
    };

    console.log(`[WhatsApp] SUCCESS:`, successLog);

    
    if (response.data.messages?.[0]?.id) {
      logTemplateToCRM(
        whatsappConfig,
        formattedPhone,
        response.data.messages[0].id,
        logData.templateName,
        'N/A',
        `Template ${logData.templateName} sent`,
        [parameters.bookingType, parameters.fareAmount, parameters.pickup, parameters.destination, parameters.tripTime]
      ).catch(e => console.error('[CRM Logging Error]', e));
    }
    res.json({ 
      success: true, 
      message: 'WhatsApp template sent successfully',
      messageId: response.data.messages?.[0]?.id 
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorLog = {
      ...logData,
      status: 'ERROR',
      error: error.response?.data || error.message,
      duration: `${duration}ms`
    };

    console.error(`[WhatsApp] ERROR:`, errorLog);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send WhatsApp template',
      details: error.response?.data?.error?.message || error.message
    });
  }
};

export const sendTripCompletedInternal = async (phone, parameters, receiptPdf = null) => {
  try {
    const whatsappConfig = {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      apiUrl: `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    };

    let formattedPhone = String(phone).replace(/\D/g, '');
    if (formattedPhone.length === 10) formattedPhone = `91${formattedPhone}`;
    else if (formattedPhone.length === 11 && formattedPhone.startsWith('0')) formattedPhone = `91${formattedPhone.slice(1)}`;
    else if (!formattedPhone.startsWith('91')) formattedPhone = `91${formattedPhone}`;

    // Upload receipt PDF to Meta Media API if provided so it can be attached to the template header
    let mediaId = null;
    const filename = receiptPdf?.filename || 'trip-receipt.pdf';
    if (receiptPdf?.buffer && whatsappConfig.accessToken && whatsappConfig.phoneNumberId) {
      try {
        const form = new FormData();
        form.append('messaging_product', 'whatsapp');
        form.append('type', 'application/pdf');
        form.append('file', new Blob([receiptPdf.buffer], { type: 'application/pdf' }), filename);

        const mediaRes = await fetch(`https://graph.facebook.com/v18.0/${whatsappConfig.phoneNumberId}/media`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${whatsappConfig.accessToken}` },
          body: form,
        });
        const mediaData = await mediaRes.json();
        if (mediaRes.ok && mediaData?.id) {
          mediaId = mediaData.id;
        } else {
          console.warn('[WhatsApp Internal] Media upload failed:', mediaData);
        }
      } catch (mediaErr) {
        console.warn('[WhatsApp Internal] Media upload error:', mediaErr.message);
      }
    }

    const templateName = process.env.WHATSAPP_TRIP_RECEIPT_TEMPLATE || 'trip_completed_receipt';

    const buildTemplatePayload = (name, withDocumentHeader = false) => {
      const components = [];
      if (withDocumentHeader && mediaId) {
        components.push({
          type: 'header',
          parameters: [
            {
              type: 'document',
              document: { id: mediaId, filename }
            }
          ]
        });
      }
      components.push({
        type: 'body',
        parameters: [
          { type: 'text', text: String(parameters.customerName || 'Customer') },
          { type: 'text', text: String(parameters.pickup || 'Pickup') },
          { type: 'text', text: String(parameters.destination || 'Drop') },
          { type: 'text', text: String(parameters.amount || '0') }
        ]
      });

      return {
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'template',
        template: {
          name,
          language: { code: 'en' },
          components
        }
      };
    };

    let usedTemplate = templateName;
    let response;
    try {
      response = await axios.post(
        whatsappConfig.apiUrl,
        buildTemplatePayload(templateName, Boolean(mediaId)),
        {
          headers: {
            'Authorization': `Bearer ${whatsappConfig.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );
    } catch (primaryErr) {
      console.warn(`[WhatsApp Internal] Template ${templateName} (withHeader=${Boolean(mediaId)}) failed:`, primaryErr.response?.data || primaryErr.message);
      if (mediaId) {
        // Retry without header in case template has Header=None
        try {
          response = await axios.post(
            whatsappConfig.apiUrl,
            buildTemplatePayload(templateName, false),
            {
              headers: {
                'Authorization': `Bearer ${whatsappConfig.accessToken}`,
                'Content-Type': 'application/json'
              }
            }
          );
        } catch (noHeaderErr) {
          if (templateName !== 'trip_completed') {
            usedTemplate = 'trip_completed';
            response = await axios.post(
              whatsappConfig.apiUrl,
              buildTemplatePayload('trip_completed', false),
              {
                headers: {
                  'Authorization': `Bearer ${whatsappConfig.accessToken}`,
                  'Content-Type': 'application/json'
                }
              }
            );
          } else {
            throw noHeaderErr;
          }
        }
      } else if (templateName !== 'trip_completed') {
        usedTemplate = 'trip_completed';
        response = await axios.post(
          whatsappConfig.apiUrl,
          buildTemplatePayload('trip_completed', false),
          {
            headers: {
              'Authorization': `Bearer ${whatsappConfig.accessToken}`,
              'Content-Type': 'application/json'
            }
          }
        );
      } else {
        throw primaryErr;
      }
    }

    if (response.data.messages?.[0]?.id) {
      logTemplateToCRM(
        whatsappConfig,
        formattedPhone,
        response.data.messages[0].id,
        usedTemplate,
        'N/A',
        `Template ${usedTemplate} sent`,
        [parameters.customerName, parameters.pickup, parameters.destination, parameters.amount]
      ).catch(e => console.error('[CRM Logging Error]', e));
    }
    return { success: true, messageId: response.data.messages?.[0]?.id };
  } catch (error) {
    console.error(`[WhatsApp Internal] ERROR:`, error.response?.data || error.message);
    throw error;
  }
};

export const sendPackageReceiptInternal = async (phone, parameters, receiptPdf = null) => {
  try {
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!accessToken || !phoneNumberId || !phone) return null;

    const apiUrl = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;

    let formattedPhone = String(phone).replace(/\D/g, '');
    if (formattedPhone.length === 10) formattedPhone = `91${formattedPhone}`;
    else if (formattedPhone.length === 11 && formattedPhone.startsWith('0')) formattedPhone = `91${formattedPhone.slice(1)}`;
    else if (!formattedPhone.startsWith('91')) formattedPhone = `91${formattedPhone}`;

    let mediaId = null;
    const filename = receiptPdf?.filename || 'package-receipt.pdf';
    if (receiptPdf?.buffer) {
      try {
        const form = new FormData();
        form.append('messaging_product', 'whatsapp');
        form.append('type', 'application/pdf');
        form.append('file', new Blob([receiptPdf.buffer], { type: 'application/pdf' }), filename);

        const mediaRes = await fetch(`https://graph.facebook.com/v18.0/${phoneNumberId}/media`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
          body: form,
        });
        const mediaData = await mediaRes.json();
        if (mediaRes.ok && mediaData?.id) {
          mediaId = mediaData.id;
        } else {
          console.warn('[WhatsApp Package] Media upload failed:', mediaData);
        }
      } catch (mediaErr) {
        console.warn('[WhatsApp Package] Media upload error:', mediaErr.message);
      }
    }

    const templateName = process.env.WHATSAPP_PACKAGE_RECEIPT_TEMPLATE || 'snp_package_payment_receipt';
    const buildPayload = (withHeader) => {
      const components = [];
      if (withHeader && mediaId) {
        components.push({
          type: 'header',
          parameters: [{ type: 'document', document: { id: mediaId, filename } }],
        });
      }
      components.push({
        type: 'body',
        parameters: [
          { type: 'text', text: String(parameters.driverName || 'Driver') },
          { type: 'text', text: String(parameters.packageName || 'Driver Package') },
          { type: 'text', text: String(parameters.billNo || 'REC-0001') },
          { type: 'text', text: String(parameters.amountPaid || '0') },
        ],
      });
      return {
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'template',
        template: { name: templateName, language: { code: 'en' }, components },
      };
    };

    try {
      const res = await axios.post(apiUrl, buildPayload(Boolean(mediaId)), {
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      });
      console.log(`[WhatsApp Package] Sent ${templateName} to ${formattedPhone}:`, res.data?.messages?.[0]?.id);
      return { success: true, messageId: res.data?.messages?.[0]?.id };
    } catch (tplErr) {
      console.warn(`[WhatsApp Package] Template ${templateName} failed:`, tplErr.response?.data || tplErr.message);
      if (mediaId) {
        // Fallback to direct document if template is still pending or has no header
        const docRes = await axios.post(
          apiUrl,
          {
            messaging_product: 'whatsapp',
            to: formattedPhone,
            type: 'document',
            document: {
              id: mediaId,
              filename,
              caption: `SNP Package Receipt (${parameters.billNo}) - ${parameters.packageName} | Paid: Rs. ${parameters.amountPaid}`,
            },
          },
          { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
        );
        return { success: true, messageId: docRes.data?.messages?.[0]?.id };
      }
      throw tplErr;
    }
  } catch (error) {
    console.error(`[WhatsApp Package] ERROR for ${phone}:`, error.response?.data || error.message);
    return { success: false, error: error.message };
  }
};

export const sendTripReceiptPdfWhatsApp = async (phone, pdfBuffer, filename, caption, parameters = null) => {
  try {
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!accessToken || !phoneNumberId || !phone || !pdfBuffer) return null;

    let formattedPhone = String(phone).replace(/\D/g, '');
    if (formattedPhone.length === 10) formattedPhone = `91${formattedPhone}`;
    else if (formattedPhone.length === 11 && formattedPhone.startsWith('0')) formattedPhone = `91${formattedPhone.slice(1)}`;
    else if (!formattedPhone.startsWith('91')) formattedPhone = `91${formattedPhone}`;

    // 1. Upload PDF receipt to Meta WhatsApp Media API
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', 'application/pdf');
    form.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), filename);

    const mediaRes = await fetch(`https://graph.facebook.com/v18.0/${phoneNumberId}/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    });
    const mediaData = await mediaRes.json();
    if (!mediaRes.ok || !mediaData?.id) {
      throw new Error(`Media upload failed: ${JSON.stringify(mediaData)}`);
    }

    // 2. Send PDF document message directly
    const payload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'document',
      document: {
        id: mediaData.id,
        filename,
        caption,
      },
    };

    const msgRes = await axios.post(
      `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log(`[WhatsApp PDF] Sent ${filename} to ${formattedPhone}:`, msgRes.data?.messages?.[0]?.id);
    return { success: true, messageId: msgRes.data?.messages?.[0]?.id };
  } catch (error) {
    console.error(`[WhatsApp PDF] Failed for ${phone}:`, error.response?.data || error.message);
    return { success: false, error: error.message };
  }
};

export const tripCompletedNotification = async (req, res) => {
  const { phone, parameters } = req.body;
  try {
    const result = await sendTripCompletedInternal(phone, parameters);
    res.json(result);
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send notification',
      details: error.response?.data?.error?.message || error.message
    });
  }
};

export const leadBookingAssignment = async (req, res) => {
  const startTime = Date.now();
  const logData = {
    timestamp: new Date().toISOString(),
    phone: req.body.phone,
    templateName: req.body.templateName,
    bookingDetails: req.body.parameters
  };

  try {
    const { phone, templateName, parameters } = req.body;

    console.log(`[WhatsApp] Starting lead assignment template send:`, logData);

    if (!phone || !templateName) {
      console.log(`[WhatsApp] ERROR - Missing required fields:`, { phone: !!phone, templateName: !!templateName });
      return res.status(400).json({ 
        success: false, 
        error: 'Phone number and template name are required' 
      });
    }

    // WhatsApp Business API configuration
    const whatsappConfig = {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      apiUrl: `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    };

    // Format phone number
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('91')) {
      formattedPhone = formattedPhone;
    } else {
      formattedPhone = '91' + formattedPhone;
    }

    console.log(`[WhatsApp] Formatted phone: ${phone} -> ${formattedPhone}`);

    // Template message payload (5 parameters matching driver_booking_assignment1 structure)
    const messagePayload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: parameters.bookingType },
              { type: 'text', text: parameters.fareAmount },
              { type: 'text', text: parameters.pickup },
              { type: 'text', text: parameters.destination },
              { type: 'text', text: parameters.tripTime }
            ]
          }
        ]
      }
    };

    console.log(`[WhatsApp] Sending lead assignment to Meta API:`, {
      url: whatsappConfig.apiUrl,
      to: formattedPhone,
      template: templateName
    });

    // Send WhatsApp message
    const response = await axios.post(whatsappConfig.apiUrl, messagePayload, {
      headers: {
        'Authorization': `Bearer ${whatsappConfig.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const duration = Date.now() - startTime;
    const successLog = {
      ...logData,
      status: 'SUCCESS',
      messageId: response.data.messages?.[0]?.id,
      duration: `${duration}ms`,
      formattedPhone
    };

    console.log(`[WhatsApp] LEAD ASSIGNMENT SUCCESS:`, successLog);

    
    if (response.data.messages?.[0]?.id) {
      logTemplateToCRM(
        whatsappConfig,
        formattedPhone,
        response.data.messages[0].id,
        logData.templateName,
        'N/A',
        `Template ${logData.templateName} sent`,
        [parameters.bookingType, parameters.fareAmount, parameters.pickup, parameters.destination, parameters.tripTime]
      ).catch(e => console.error('[CRM Logging Error]', e));
    }
    res.json({ 
      success: true, 
      message: 'WhatsApp lead assignment template sent successfully',
      messageId: response.data.messages?.[0]?.id 
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorLog = {
      ...logData,
      status: 'ERROR',
      error: error.response?.data || error.message,
      duration: `${duration}ms`
    };

    console.error(`[WhatsApp] LEAD ASSIGNMENT ERROR:`, errorLog);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send WhatsApp lead assignment template',
      details: error.response?.data?.error?.message || error.message
    });
  }
};

export const leadBookingConfirmation = async (req, res) => {
  const startTime = Date.now();
  const logData = {
    timestamp: new Date().toISOString(),
    phone: req.body.phone,
    templateName: req.body.templateName,
    bookingDetails: req.body.parameters
  };

  try {
    const { phone, templateName, parameters } = req.body;

    console.log(`[WhatsApp] Starting lead confirmation template send:`, logData);

    if (!phone || !templateName) {
      console.log(`[WhatsApp] ERROR - Missing required fields:`, { phone: !!phone, templateName: !!templateName });
      return res.status(400).json({ 
        success: false, 
        error: 'Phone number and template name are required' 
      });
    }

    // WhatsApp Business API configuration
    const whatsappConfig = {
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
      apiUrl: `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    };

    // Format phone number
    let formattedPhone = phone.replace(/\D/g, '');
    if (formattedPhone.startsWith('91')) {
      formattedPhone = formattedPhone;
    } else {
      formattedPhone = '91' + formattedPhone;
    }

    console.log(`[WhatsApp] Formatted phone: ${phone} -> ${formattedPhone}`);

    // Template message payload (6 parameters matching driver_booking_confirmation2 structure)
    const messagePayload = {
      messaging_product: 'whatsapp',
      to: formattedPhone,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: parameters.bookingType },
              { type: 'text', text: parameters.fareAmount },
              { type: 'text', text: parameters.pickup },
              { type: 'text', text: parameters.destination },
              { type: 'text', text: parameters.pickupTime },
              { type: 'text', text: parameters.customerContact }
            ]
          }
        ]
      }
    };

    console.log(`[WhatsApp] Sending lead confirmation to Meta API:`, {
      url: whatsappConfig.apiUrl,
      to: formattedPhone,
      template: templateName
    });

    // Send WhatsApp message
    const response = await axios.post(whatsappConfig.apiUrl, messagePayload, {
      headers: {
        'Authorization': `Bearer ${whatsappConfig.accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const duration = Date.now() - startTime;
    const successLog = {
      ...logData,
      status: 'SUCCESS',
      messageId: response.data.messages?.[0]?.id,
      duration: `${duration}ms`,
      formattedPhone
    };

    console.log(`[WhatsApp] LEAD CONFIRMATION SUCCESS:`, successLog);

    
    if (response.data.messages?.[0]?.id) {
      logTemplateToCRM(
        whatsappConfig,
        formattedPhone,
        response.data.messages[0].id,
        logData.templateName,
        'N/A',
        `Template ${logData.templateName} sent`,
        [parameters.bookingType, parameters.fareAmount, parameters.pickup, parameters.destination, parameters.pickupTime, parameters.customerContact]
      ).catch(e => console.error('[CRM Logging Error]', e));
    }
    res.json({ 
      success: true, 
      message: 'WhatsApp lead confirmation template sent successfully',
      messageId: response.data.messages?.[0]?.id 
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorLog = {
      ...logData,
      status: 'ERROR',
      error: error.response?.data || error.message,
      duration: `${duration}ms`
    };

    console.error(`[WhatsApp] LEAD CONFIRMATION ERROR:`, errorLog);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send WhatsApp lead confirmation template',
      details: error.response?.data?.error?.message || error.message
    });
  }
};

export const logTemplateToCRM = async (whatsappConfig, customerPhone, messageId, templateName, orderId, templateContent, templateParameters, templateButtons = undefined) => {
  try {
    const crmApiUrl = 'https://whatsapp.api.luisant.cloud/whatsapp/external/log-message';
    const crmApiKey = process.env.EXTERNAL_API_KEY || 'default-secret-key';
    
    const payload = {
      phoneNumberId: whatsappConfig.phoneId || process.env.WHATSAPP_PHONE_NUMBER_ID,
      customerPhone: customerPhone,
      messageId: messageId,
      templateName: templateName,
      websiteId: 'drivemate',
      orderId: orderId,
      templateLanguage: 'en',
      templateContent: templateContent,
      templateParameters: templateParameters,
      templateButtons: templateButtons
    };

    await axios.post(crmApiUrl, payload, {
      headers: {
        'Authorization': `Bearer ${crmApiKey}`,
        'Content-Type': 'application/json'
      }
    });
    console.log(`[WhatsApp] ✅ Successfully logged template ${templateName} to CRM for ref ${orderId}`);
  } catch (error) {
    console.error('[WhatsApp] ❌ Failed to log template to CRM:', error.response?.data || error.message);
  }
};