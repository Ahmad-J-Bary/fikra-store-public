//! Send password-reset mail through SMTP. The token is never written to logs.

use crate::config::MailConfig;
use lettre::message::Mailbox;
use lettre::transport::smtp::authentication::Credentials;
use lettre::{AsyncSmtpTransport, AsyncTransport, Message, Tokio1Executor};

pub async fn send_password_reset(
    mail: &MailConfig,
    to: &str,
    reset_url: &str,
) -> Result<(), String> {
    if !mail.is_configured() {
        return Err("SMTP is not configured".to_string());
    }
    let from: Mailbox = mail
        .from
        .parse()
        .map_err(|_| "SMTP_FROM is not a valid email".to_string())?;
    let recipient: Mailbox = to
        .parse()
        .map_err(|_| "The account email is not valid".to_string())?;
    let body = format!(
        "لإعادة تعيين كلمة المرور في متجر فكرة افتح هذا الرابط خلال ساعة:\n\n{reset_url}\n\nإذا لم تطلب ذلك فتجاهل هذه الرسالة."
    );
    let message = Message::builder()
        .from(from)
        .to(recipient)
        .subject("إعادة تعيين كلمة المرور")
        .body(body)
        .map_err(|_| "Could not build the reset email".to_string())?;

    let mailer = AsyncSmtpTransport::<Tokio1Executor>::starttls_relay(&mail.host)
        .map_err(|_| "Could not connect to the mail server".to_string())?
        .port(mail.port)
        .credentials(Credentials::new(mail.user.clone(), mail.pass.clone()))
        .build();

    mailer
        .send(message)
        .await
        .map_err(|_| "Could not send the reset email".to_string())?;
    Ok(())
}
