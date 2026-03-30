#!/usr/bin/env python3
"""
Test script for Telegram notifications.

This script sends a test message to verify that Telegram notifications are working.

Setup:
1. Create a Telegram bot: Message @BotFather on Telegram → /newbot → copy the token
2. Create a group/channel and add the bot as administrator
3. Get the chat_id:
   - Send a message to the group/channel
   - Forward that message to @userinfobot or @getidsbot
   - The bot will reply with the chat_id (negative for groups)
4. Add to .env:
   TELEGRAM_BOT_TOKEN=your_bot_token
   TELEGRAM_CHAT_ID=your_chat_id
   TELEGRAM_ENABLED=true

Usage:
    cd backend
    python test_telegram.py

Expected output:
- If configured correctly: "✅ Test message sent successfully!"
- If not configured: Error messages explaining what's missing
"""

import asyncio
import sys
from pathlib import Path

# Add backend directory to path so we can import config
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

from config.config import settings
from core.telegram_notification import _send_message


async def test_telegram():
    """Send a test message to Telegram."""
    print("Testing Telegram notification...")

    # Check if Telegram is enabled and configured
    if not settings.telegram_enabled:
        print("❌ Telegram notifications are disabled (TELEGRAM_ENABLED=false)")
        return False

    if not settings.telegram_bot_token:
        print("❌ TELEGRAM_BOT_TOKEN not set in .env")
        return False

    if not settings.telegram_chat_id:
        print("❌ TELEGRAM_CHAT_ID not set in .env")
        print("   To get chat_id:")
        print("   1. Add your bot to a group or channel")
        print("   2. Send a message to the group/channel")
        print("   3. Forward that message to @userinfobot or @getidsbot")
        print("   4. The bot will reply with the chat_id (negative number for groups)")
        return False

    # Create test message
    test_message = """
🧪 TEST MESSAGE - TongStore Telegram Integration

✅ Configuration loaded successfully!
📅 Date: {current_date}
🤖 Bot Token: {token_prefix}...
💬 Chat ID: {chat_id}

If you received this message, Telegram notifications are working! 🎉

---
TongStore Test Script
    """.format(
        current_date="March 30, 2026",
        token_prefix=settings.telegram_bot_token[:10],
        chat_id=settings.telegram_chat_id
    ).strip()

    print(f"📤 Sending test message to chat_id: {settings.telegram_chat_id}")
    print(f"🤖 Using bot token: {settings.telegram_bot_token[:15]}...")

    # Send the message
    success = await _send_message(test_message)

    if success:
        print("✅ Test message sent successfully!")
        print("📱 Check your Telegram chat for the test message.")
        return True
    else:
        print("❌ Failed to send test message.")
        print("🔍 Check the logs above for error details.")
        return False


if __name__ == "__main__":
    try:
        result = asyncio.run(test_telegram())
        sys.exit(0 if result else 1)
    except KeyboardInterrupt:
        print("\n🛑 Test cancelled by user")
        sys.exit(1)
    except Exception as e:
        print(f"💥 Unexpected error: {e}")
        sys.exit(1)