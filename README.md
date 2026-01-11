# WhatsApp Marketing Bot with AI Integration 🤖

A powerful WhatsApp marketing automation bot powered by Google Gemini AI, designed to help businesses send targeted marketing campaigns and provide intelligent customer support responses automatically.

## 🌟 Features

- **AI-Powered Responses**: Integrates Google Gemini AI for intelligent, context-aware customer responses
- **Marketing Campaigns**: Automated bulk messaging to target numbers with validation
- **Chat History**: Maintains persistent conversation logs for each contact
- **Rate Limiting**: Built-in rate limiting to prevent spam and abuse
- **WhatsApp Web Integration**: Uses WhatsApp Web.js for seamless WhatsApp integration
- **Contact Management**: Automatic phone number extraction and formatting
- **Error Handling**: Robust error handling and automatic retry logic
- **Configuration Management**: Centralized config file for easy customization
- **Antmed Assist**: AI assistant persona focused on converting inquiries into leads

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v14.0.0 or higher)
- **npm** (v6.0.0 or higher)
- **A Google Gemini API Key** (for AI responses) - [Get one here](https://ai.google.dev/)
- **WhatsApp Account** (for QR code login)
- **Windows/Linux/macOS** operating system

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/whatsapp-marketing-bot.git
cd whatsapp-marketing-bot
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure the Bot

#### Set up Gemini API Keys

Create a file at `./data/gemini_keys.json`:

```json
{
  "keys": [
    "YOUR_GEMINI_API_KEY_1",
    "YOUR_GEMINI_API_KEY_2"
  ],
  "currentIndex": 0
}
```

You can add multiple API keys for rotation if you hit rate limits.

#### Set up Target Numbers

Create a file at `./data/target_numbers.json` with your marketing targets:

```json
[
  "9319444599",
  "9876543210",
  "9123456789"
]
```

**Note**: Use Indian phone numbers (10 digits) or international format (with country code).

#### Set up Marketing Message

Create a file at `./data/advertisement_message.txt`:

```
🏥 Holter Monitor Rental - Just ₹600!

✅ No technician required
✅ Expert-generated reports
✅ 1-year warranty even on rentals
✅ Hospital-quality reports

📞 Contact Ashish Tiwari: 9319444599

For bookings and more info, visit our website!
```

#### Customize Configuration

Edit `src/config/config.ts` to customize:

- Company name and contact details
- Gemini model and token limits
- Rate limiting settings
- Message delays
- System prompt for AI responses

## 🎯 System Prompt - "Antmed Assist"

The bot uses an intelligent system prompt called **"Antmed Assist"** that:

- Provides customer support for Holter Monitor rentals
- Converts inquiries into booking opportunities
- Maintains a professional and helpful tone
- Asks qualifying questions like location and rental dates
- Always provides contact information before ending conversations

### Customizing the System Prompt

Edit `src/config/config.ts` to modify the `SYSTEM_PROMPT` property with your own business messaging.

**Key Characteristics:**

- 🧑‍⚕️ Professional tone and behavior
- 💼 Sales-focused approach with lead conversion
- 🛑 Clear boundaries on what the AI should and shouldn't do
- 📞 Always promotes contact information
- 🎯 Guides users toward booking/inquiry completion

## 📦 Project Structure

```
wb-bot/
├── src/
│   ├── bot/
│   │   └── whatsappBot.ts          # Main bot class
│   ├── services/
│   │   ├── geminiService.ts        # Gemini AI integration
│   │   ├── marketingService.ts     # Marketing campaign logic
│   │   ├── fileManager.ts          # File operations
│   │   └── commandHandler.ts       # Bot commands
│   ├── utils/
│   │   ├── utils.ts                # Types and utilities
│   │   └── messageQueue.ts         # Message queue handler
│   ├── config/
│   │   └── config.ts               # Configuration file
│   └── main.ts                     # Entry point
├── chat_files/                     # Chat history directory
├── data/
│   ├── target_numbers.json         # Target phone numbers
│   ├── gemini_keys.json            # Gemini API keys
│   ├── advertisement_message.txt   # Marketing message
│   └── processed_numbers.json      # Processed campaign numbers
├── dist/                           # Compiled JavaScript
├── package.json
├── tsconfig.json
└── README.md
```

## 🔧 Building and Running

### Build the Project

```bash
npm run build
```

This compiles TypeScript to JavaScript and outputs to the `dist/` directory.

### Run the Bot

```bash
npm start
```

The bot will:

1. Display a QR code in the terminal
2. Scan the QR code with your WhatsApp mobile app
3. Connect to WhatsApp Web
4. Start listening for messages and running marketing campaigns

### Watch Mode (Development)

```bash
npm run watch
```

Automatically recompiles TypeScript when you make changes.

## 📱 Using the Bot

### Receiving Customer Messages

Once the bot is running:

1. Any WhatsApp message to your bot account will be received
2. The phone number is automatically extracted from the sender
3. The AI (Gemini) generates an intelligent response based on the system prompt
4. Chat history is saved to `./chat_files/{phoneNumber}.txt`

### Bot Commands

Users can interact with the bot using these commands:

- **/help** - Display help message and bot features
- **/status** - Check if bot is running
- **/info** - Get business contact information
- **/time** - Get current date and time
- **/echo [message]** - Echo back the user's message

For any other message, the bot treats it as a customer inquiry and generates an AI response.

### Marketing Campaigns

The bot automatically:

1. Reads phone numbers from `data/target_numbers.json`
2. Validates if the number is registered on WhatsApp
3. Sends the marketing message from `data/advertisement_message.txt`
4. Logs results in `data/processed_numbers.json`
5. Maintains rate limiting to avoid spam/blocking

## ⚙️ Configuration Options

Key configuration variables in `src/config/config.ts`:

| Setting                   | Default              | Description                       |
| ------------------------- | -------------------- | --------------------------------- |
| `CHAT_FILES_DIR`        | `./chat_files`     | Directory to store chat histories |
| `MESSAGE_DELAY`         | `1000ms`           | Delay between responses           |
| `RATE_LIMIT_PER_MINUTE` | `10`               | Max messages per minute           |
| `RATE_LIMIT_PER_HOUR`   | `200`              | Max messages per hour             |
| `MESSAGE_SEND_DELAY`    | `5000ms`           | Delay between marketing messages  |
| `GEMINI_MODEL`          | `gemini-2.5-flash` | AI model to use                   |
| `GEMINI_MAX_TOKENS`     | `1000`             | Max response tokens               |
| `GEMINI_DAILY_LIMIT`    | `1500`             | Daily API request limit           |
| `COMPANY_NAME`          | `Antmedical`       | Your company name                 |
| `CONTACT_PERSON`        | `Ashish Tiwari`    | Primary contact name              |
| `CONTACT_NUMBER`        | `9319444599`       | Contact phone number              |

## 🐛 Troubleshooting

### "No LID for user" Error

- Ensure you're using valid, registered WhatsApp numbers
- For Indian numbers, the bot automatically adds the +91 country code
- Check that the number format is correct (10-15 digits)

### Phone Numbers Showing as IDs

- The bot extracts actual phone numbers using regex: `message.from.replace(/[^0-9]/g, "")`
- Chat files are saved with the actual phone number, not WhatsApp's internal ID
- If you see IDs in logs, the bot still processes them correctly internally

### Gemini API Rate Limit

- Add multiple API keys to `gemini_keys.json`
- The bot automatically rotates between keys
- Each key has a default limit of 1500 requests/day

### Bot Not Responding

- Check that the bot is still initialized: Review console logs
- Verify Gemini API key is valid and has quota remaining
- Check chat file permissions in `./chat_files/` directory
- Ensure the target numbers are valid WhatsApp numbers

### WhatsApp Login Issues

- Delete the `session.json` file and rescan the QR code
- Ensure your WhatsApp mobile app is connected
- Check your internet connection
- Try logging in from a different browser/device if stuck

## 📊 Monitoring

### Check Bot Status

The bot logs status information to the console:

- ✅ Bot ready status
- 📥 Incoming messages
- 📤 Outgoing responses
- 📊 Campaign progress

### View Chat Histories

Chat files are stored in `./chat_files/{phoneNumber}.txt` with format:

```
[2026-01-11 10:30:45] USER: Hi, I need information about Holter monitors
[2026-01-11 10:31:02] BOT: Hello! Thanks for reaching out...
[2026-01-11 10:35:12] USER: What's the cost?
[2026-01-11 10:35:28] BOT: Our Holter Monitor rental is just ₹600...
```

### Monitor Marketing Campaign

Check `./data/processed_numbers.json` for campaign results:

```json
{
  "9319444599": {
    "sent": true,
    "timestamp": 1234567890,
    "error": null
  },
  "9876543210": {
    "sent": false,
    "timestamp": 1234567891,
    "error": "Number not registered on WhatsApp"
  }
}
```

## 🔐 Security Notes

⚠️ **Important Security Considerations:**

1. **API Keys**: Never commit `gemini_keys.json` to public repositories
2. **Session Files**: Add `session.json` to `.gitignore` (keeps you logged in)
3. **Phone Numbers**: Be responsible when using marketing features
4. **Rate Limiting**: Respect WhatsApp's rate limits to avoid account bans
5. **Privacy**: Save chat data responsibly and comply with data protection laws
6. **Consent**: Ensure you have proper consent before sending marketing messages

### Recommended .gitignore

```
node_modules/
dist/
session.json
data/gemini_keys.json
chat_files/
*.log
.env
.env.local
```

## 📈 Performance Tips

1. **Increase MESSAGE_SEND_DELAY** for marketing to avoid rate limits (default 5000ms)
2. **Use multiple Gemini API keys** to handle more concurrent requests
3. **Monitor RATE_LIMIT settings** based on your WhatsApp account tier
4. **Clean up old chat files** periodically to save disk space
5. **Use `npm run watch`** during development for faster iteration
6. **Test with small batches** before running full campaigns

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚖️ Disclaimer

This bot is designed for legitimate business communication and marketing purposes. Users are responsible for:

- ✅ Obtaining proper consent before sending marketing messages
- ✅ Complying with WhatsApp's Terms of Service
- ✅ Following local laws regarding unsolicited messages and spam
- ✅ Respecting user privacy and data protection regulations (GDPR, CCPA, etc.)
- ✅ Not using this tool to harass, threaten, or deceive users

**Misuse of this tool for spam, harassment, phishing, or illegal activities is prohibited and may result in WhatsApp account suspension.**

## 📞 Support

For issues, questions, or suggestions:

1. Check the **Troubleshooting** section above
2. Review existing GitHub issues
3. Create a new issue with detailed description and logs
4. For urgent support: Contact **Ashish Tiwari** at **9319444599**

## 🚀 Roadmap

Future features planned:

- [ ] Database integration (MongoDB/PostgreSQL)
- [ ] Dashboard UI for campaign management
- [ ] Advanced analytics and reporting
- [ ] Multi-language support
- [ ] WhatsApp webhook integration
- [ ] Scheduled campaigns
- [ ] User authentication system
- [ ] API endpoints for external integrations
- [ ] Template message builder
- [ ] A/B testing for messages

## 🎯 Use Cases

This bot is perfect for:

- 🏥 **Healthcare/Medical Services** - Promote tests, devices, and consultations
- 🛍️ **E-commerce** - Send product updates and promotional offers
- 🏨 **Hospitality** - Manage bookings and customer inquiries
- 💼 **B2B Services** - Lead generation and customer engagement
- 📚 **Education** - Course promotions and student support
- 🚗 **Automotive** - Service reminders and sales campaigns

## ⭐ Acknowledgments

- [WhatsApp Web.js](https://github.com/pedroslopez/whatsapp-web.js) - WhatsApp integration
- [Google Gemini AI](https://ai.google.dev/) - AI responses and intelligence
- [Node.js](https://nodejs.org/) - Runtime environment
- [TypeScript](https://www.typescriptlang.org/) - Type safety and development experience
- [Puppeteer](https://pptr.dev/) - Browser automation

---

## 📊 Quick Stats

- **Lines of Code**: 2000+
- **Modules**: 8
- **Languages**: TypeScript, JavaScript
- **Dependencies**: 5 core packages
- **AI Integration**: Google Gemini API
- **Target Platform**: WhatsApp Web

---

**Made with ❤️ for Antmedical**

**Automated WhatsApp marketing with AI-powered customer engagement**

For Holter Monitor rental services and medical equipment distribution

**Contact**: Ashish Tiwari | 📱 9319444599

---

**Last Updated**: January 2026
**Version**: 2.0.0
**Status**: Production Ready ✅
