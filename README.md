# CryptoScope

**A cryptocurrency market tracking platform built with Flask and the CoinGecko API.**

CryptoScope is a web-based cryptocurrency tracker designed to help users explore market movements, monitor cryptocurrency prices, discover trending coins, compare assets, and manage personal watchlists.

The application combines real-time cryptocurrency market data with a clean, responsive interface and user-specific features.

## Features

- **Market Overview** — View cryptocurrency market information and key market statistics.
- **Markets** — Explore cryptocurrency prices and market performance.
- **Trending Coins** — Discover cryptocurrencies receiving market attention.
- **Recently Added Coins** — Track newly discovered cryptocurrencies using periodic coin discovery.
- **Compare Coins** — Compare cryptocurrency market information.
- **Categories** — Explore cryptocurrencies by market category.
- **Personal Watchlist** — Save and manage favourite cryptocurrencies.
- **User Authentication** — Register, log in, and maintain individual accounts.
- **Responsive Interface** — Access CryptoScope across desktop and mobile devices.
- **Background Discovery** — Automatically check for newly discovered coins using a scheduled background worker.
- **API Caching and Fallbacks** — Improve performance and handle temporary API availability issues.

## Screenshots

### Dashboard
![CryptoScope Dashboard](docs/screenshots/dashboard.webp)

### Cryptocurrency Markets
![CryptoScope Markets](docs/screenshots/markets.webp)

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend development |
| Flask | Web application framework |
| JavaScript | Frontend interactions |
| HTML5 | Page structure |
| CSS3 | Styling and responsive design |
| SQLite | Local development database |
| PostgreSQL | Production database |
| SQLAlchemy | Database management |
| CoinGecko API | Cryptocurrency market data |
| APScheduler | Background scheduling |
| Flask-Login | User authentication |
| Flask-WTF | CSRF protection |
| Flask-Caching | API response caching |

## Project Structure

```text
CryptoScope/
├── app/
│   ├── database/
│   ├── models/
│   ├── routes/
│   └── services/
├── static/
│   ├── css/
│   ├── images/
│   └── js/
├── templates/
├── instance/
├── app.py
├── worker.py
├── config.py
├── requirements.txt
├── .env
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.13
- Git
- A CoinGecko API key

### 1. Clone the repository

```bash
git clone https://github.com/temi-labs/CryptoScope.git
cd CryptoScope
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it:

**Windows (Git Bash):**
```bash
source venv/Scripts/activate
```

**Windows (Command Prompt):**
```bash
venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root:

```env
SECRET_KEY=your-secret-key
COINGECKO_API_KEY=your-coingecko-api-key
FLASK_DEBUG=true
```

For production, configure `DATABASE_URL` with your PostgreSQL connection string and set `FLASK_DEBUG=false`.

Never commit your `.env` file or expose your API key.

### 5. Run the application

```bash
python app.py
```

Open your browser and visit:

```text
http://127.0.0.1:5000
```

### 6. Run the background worker

In a separate terminal, activate the virtual environment and run:

```bash
python worker.py
```

The worker handles scheduled cryptocurrency discovery independently of the web application.

## API Information

CryptoScope uses the [CoinGecko API](https://www.coingecko.com/en/api) to retrieve cryptocurrency information.

API access and available endpoints depend on the selected CoinGecko plan.

## Database

CryptoScope uses SQLite for local development and supports PostgreSQL for production deployment.

User accounts and watchlists are stored in the database, allowing each user to maintain their own saved cryptocurrencies.

## Project Status

**Active Development**

CryptoScope is being developed as a portfolio project, with ongoing improvements to its backend architecture, security, performance, and user experience.

## Live Demo

**CryptoScope:** https://cryptoscope-2ft0.onrender.com

## Deployment

- **Web Hosting:** Render (Free Web Service)
- **Database:** Neon PostgreSQL
- **Scheduled Coin Discovery:** GitHub Actions
- **Production Server:** Gunicorn

The production application is hosted on Render, uses Neon PostgreSQL for persistent data storage, and runs scheduled coin discovery through GitHub Actions.

## Author

**temi-labs**

GitHub: [@temi-labs](https://github.com/temi-labs)

## License

This project is licensed under the [MIT License](LICENSE).

---

*CryptoScope — Track the market. Understand the movement.*