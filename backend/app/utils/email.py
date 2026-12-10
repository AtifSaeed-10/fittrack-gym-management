import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.database import settings


def send_otp_email(to_email: str, otp_code: str):
    if not settings.smtp_username or not settings.smtp_password:
        raise ValueError("SMTP credentials are not configured")

    msg = MIMEMultipart()
    msg["From"] = settings.email_from
    msg["To"] = to_email
    msg["Subject"] = "FitTrack Password Reset OTP"

    body = f"""
    Hello,

    You have requested to reset your FitTrack password.
    Your One-Time Password (OTP) reset code is: {otp_code}

    This code will expire in 10 minutes. If you did not request this, please ignore this email.

    Regards,
    FitTrack Security Team
    """

    msg.attach(MIMEText(body, "plain"))

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
            server.starttls()
            server.login(settings.smtp_username, settings.smtp_password)
            server.sendmail(settings.email_from, to_email, msg.as_string())
    except Exception as e:
        raise RuntimeError(f"Failed to send email: {str(e)}")
