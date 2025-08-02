# 💸 Bayad Buddy

Your Smart Debt Tracker and Payment Reminder App

Bayad Buddy is a lightweight, modern web app designed to help individuals and small lending businesses manage debts, borrowers, and payment reminders effortlessly.

Built with Next.js and Supabase, the app delivers a smooth, serverless experience with real-time updates, secure user authentication, and scalable data handling — all without the need for traditional backend infrastructure.

## 🔑 Key Features

✅ **Borrower Management**

- Add and organize borrowers with contact details and profile notes

💰 **Debt Tracking**

- Create, view, and update debts — including amount, due date, interest type (fixed/percentage), and notes

🧾 **Payment History**

- Record full or partial payments, track outstanding balances, and view transaction logs

🔔 **Smart Reminders**

- Get notified via SMS or email for upcoming or overdue payments (integrated via Supabase functions or third-party services like Twilio)

📊 **Dashboard & Reports**

- Gain insight into payment status, total collections, and overdue debts in real time

🔐 **Secure Login & Role-Based Access**

- Built with Supabase Auth for secure session management

🌐 **Mobile-Responsive Interface**

- Optimized for both desktop and mobile use, perfect for field agents or on-the-go users

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account (for production)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/bayad-buddy.git
   cd bayad-buddy
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🛠️ Tech Stack

- **Framework**: Next.js 15 with App Router
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + Custom Components
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Icons**: Lucide React
- **Forms**: React Hook Form + Zod
- **Date Handling**: date-fns

## 📁 Project Structure

```
bayad-buddy/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── dashboard/         # Dashboard page
│   │   ├── borrowers/         # Borrower management
│   │   ├── debts/            # Debt tracking
│   │   ├── payments/         # Payment history
│   │   ├── globals.css       # Global styles
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # Landing page
│   ├── components/
│   │   ├── ui/               # Reusable UI components
│   │   └── layout/           # Layout components
│   └── lib/
│       ├── supabase.ts       # Supabase client
│       └── utils.ts          # Utility functions
├── public/                   # Static assets
└── package.json
```

## 🎨 Features Overview

### Dashboard

- Overview of total debts, collections, and overdue amounts
- Recent debt entries with status indicators
- Quick action buttons for common tasks
- Real-time statistics and metrics

### Borrower Management

- Add, edit, and organize borrower information
- Contact details and profile notes
- Search and filter functionality
- Debt history per borrower

### Debt Tracking

- Create new debt entries with flexible interest options
- Track payment schedules and due dates
- Status indicators (Active, Overdue, Paid)
- Interest calculation (fixed amount or percentage)

### Payment History

- Record full or partial payments
- Track remaining balances
- Payment history with timestamps
- Collection statistics and reports

## 🔧 Configuration

### Supabase Setup

1. Create a new Supabase project
2. Set up the following tables:

```sql
-- Borrowers table
CREATE TABLE borrowers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  notes TEXT,
  user_id UUID REFERENCES auth.users(id)
);

-- Debts table
CREATE TABLE debts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  borrower_id UUID REFERENCES borrowers(id),
  amount DECIMAL NOT NULL,
  interest_type TEXT CHECK (interest_type IN ('fixed', 'percentage')),
  interest_rate DECIMAL NOT NULL,
  due_date DATE NOT NULL,
  notes TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paid', 'overdue')),
  user_id UUID REFERENCES auth.users(id)
);

-- Payments table
CREATE TABLE payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  debt_id UUID REFERENCES debts(id),
  amount DECIMAL NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  user_id UUID REFERENCES auth.users(id)
);
```

3. Enable Row Level Security (RLS) and create policies
4. Set up authentication providers

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Other Platforms

The app can be deployed to any platform that supports Next.js:

- Netlify
- Railway
- DigitalOcean App Platform
- AWS Amplify

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) for the amazing React framework
- [Supabase](https://supabase.com/) for the backend-as-a-service
- [Tailwind CSS](https://tailwindcss.com/) for the utility-first CSS framework
- [Radix UI](https://www.radix-ui.com/) for accessible UI components
- [Lucide](https://lucide.dev/) for beautiful icons

## 📞 Support

If you have any questions or need help, please open an issue on GitHub or contact us at support@bayadbuddy.com

---

Made with ❤️ for the Filipino lending community
