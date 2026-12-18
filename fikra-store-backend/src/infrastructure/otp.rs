use crate::application::ports::{OtpProvider, WhatsAppSender};
use async_trait::async_trait;
use std::sync::Arc;

/// Development OTP provider: writes the code to the log. Used when the
/// WhatsApp Cloud API is not configured.
pub struct LogOtpProvider;

#[async_trait]
impl OtpProvider for LogOtpProvider {
    async fn send(&self, phone: &str, code: &str) -> Result<(), String> {
        tracing::info!("OTP code for {phone}: {code}");
        Ok(())
    }
}

/// Production OTP provider: sends the code through the WhatsAppSender port.
/// Any WhatsApp provider (Meta Cloud API or another one) can be plugged in.
pub struct WhatsAppOtpProvider {
    sender: Arc<dyn WhatsAppSender>,
}

impl WhatsAppOtpProvider {
    pub fn new(sender: Arc<dyn WhatsAppSender>) -> Self {
        Self { sender }
    }
}

#[async_trait]
impl OtpProvider for WhatsAppOtpProvider {
    async fn send(&self, phone: &str, code: &str) -> Result<(), String> {
        if !self.sender.is_configured() {
            return Err("WhatsApp OTP provider is not configured".to_string());
        }
        let body = format!("رمز التحقق لمتجر فكرة: {code}");
        self.sender.send_text(phone, &body).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Mutex;

    struct FakeSender {
        configured: bool,
        sent: Mutex<Vec<(String, String)>>,
    }

    #[async_trait]
    impl WhatsAppSender for FakeSender {
        fn is_configured(&self) -> bool {
            self.configured
        }

        async fn send_text(&self, to: &str, body: &str) -> Result<(), String> {
            self.sent
                .lock()
                .unwrap()
                .push((to.to_string(), body.to_string()));
            Ok(())
        }

        async fn send_document(
            &self,
            _to: &str,
            _bytes: Vec<u8>,
            _file_name: &str,
            _caption: &str,
        ) -> Result<(), String> {
            Ok(())
        }
    }

    #[tokio::test]
    async fn whatsapp_provider_sends_the_code_through_the_whatsapp_port() {
        let sender = Arc::new(FakeSender {
            configured: true,
            sent: Mutex::new(Vec::new()),
        });
        let provider = WhatsAppOtpProvider::new(sender.clone());
        provider.send("963991234567", "123456").await.unwrap();

        let sent = sender.sent.lock().unwrap();
        assert_eq!(sent.len(), 1);
        assert_eq!(sent[0].0, "963991234567");
        assert!(sent[0].1.contains("123456"));
        assert!(sent[0].1.contains("رمز التحقق"));
    }

    #[tokio::test]
    async fn whatsapp_provider_refuses_when_not_configured() {
        let sender = Arc::new(FakeSender {
            configured: false,
            sent: Mutex::new(Vec::new()),
        });
        let provider = WhatsAppOtpProvider::new(sender.clone());
        assert!(provider.send("963991234567", "123456").await.is_err());
        assert!(sender.sent.lock().unwrap().is_empty());
    }
}
