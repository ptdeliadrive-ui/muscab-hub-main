# Muscab Hub

Aplikasi web untuk manajemen voting dan materi organisasi Muscab dengan fitur autentikasi berbasis Supabase.

## 🚀 Fitur Utama

- **Sistem Voting**: Voting kandidat dengan real-time updates
- **Manajemen Materi**: Upload dan download file materi
- **Autentikasi**: Login dengan email dan role-based access control
- **Admin Panel**: Kontrol penuh untuk admin users
- **Responsive Design**: UI modern dengan Tailwind CSS dan Shadcn/UI

## 🛠️ Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS + Shadcn/UI
- **Backend**: Supabase (Database + Auth)
- **Build Tool**: Vite
- **Testing**: Vitest + Playwright

## 📋 Prerequisites

- Node.js 18+
- npm atau bun
- Akun Supabase

## 🚀 Setup & Installation

1. **Clone repository**
   ```bash
   git clone <repository-url>
   cd muscabh-hub-main
   ```

2. **Install dependencies**
   ```bash
   npm install
   # atau
   bun install
   ```

3. **Setup environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit file `.env` dan isi dengan konfigurasi Supabase Anda:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
   VITE_ADMIN_EMAILS=admin@example.com
   ```

4. **Setup Supabase**
   - Buat project baru di [Supabase](https://supabase.com)
   - Jalankan migrations dari folder `supabase/migrations/`
   - Copy URL dan API key ke file `.env`

5. **Run development server**
   ```bash
   npm run dev
   # atau
   bun run dev
   ```

## � Deployment untuk High Concurrency (1000+ Users)

### 🥇 **RECOMMENDED: Vercel (Production Ready)**

**Kenapa Vercel?**
- ✅ Global CDN dengan 100+ edge locations
- ✅ Auto-scaling untuk traffic spikes
- ✅ Built-in React optimization
- ✅ Real-time analytics & monitoring
- ✅ Zero cold starts untuk static sites
- ✅ Cost-effective untuk 1000 concurrent users

**Setup Vercel:**
```bash
# Install Vercel CLI
npm i -g vercel

# Login dan deploy
vercel login
vercel --prod

# Set environment variables di dashboard Vercel
# VITE_SUPABASE_URL
# VITE_SUPABASE_PUBLISHABLE_KEY
# VITE_ADMIN_EMAILS
```

**Performance Expectations:**
- Response time: <100ms globally
- 99.9% uptime SLA
- Handles 1000+ concurrent users dengan mudah

---

### 🥈 **Alternative: AWS S3 + CloudFront (Cost Optimized)**

**Kenapa AWS?**
- ✅ Extremely scalable (milyaran requests/hari)
- ✅ Cost-effective untuk high traffic
- ✅ Global edge locations
- ✅ Advanced caching & optimization

**Setup AWS:**
```bash
# Install AWS CLI
# Follow deploy-aws.md untuk step-by-step guide

# Quick deploy script
chmod +x deploy.sh
./deploy.sh aws
```

**Cost untuk 1000 concurrent users:** ~$10-20/month

---

### 📊 **Performance Monitoring**

**Real-time Monitoring:**
- Vercel Analytics (response times, errors)
- Supabase Dashboard (database performance)
- Browser DevTools (Core Web Vitals)

**Load Testing:**
```bash
# Install Artillery untuk load testing
npm install -g artillery

# Run load test simulation
chmod +x load-test.sh
./load-test.sh
```

---

### ⚡ **Optimization untuk 1000+ Users**

**Frontend Optimizations:**
- Code splitting dengan dynamic imports
- Image optimization (WebP, lazy loading)
- Service Worker untuk caching
- CDN delivery untuk assets

**Backend Optimizations:**
- Supabase connection pooling
- Database indexes untuk queries cepat
- RLS policies untuk security
- API rate limiting

**Database Schema Optimizations:**
```sql
-- Add performance indexes
CREATE INDEX CONCURRENTLY idx_candidates_votes ON candidates(votes DESC);
CREATE INDEX CONCURRENTLY idx_materials_category ON materials(category);
CREATE INDEX CONCURRENTLY idx_materials_created ON materials(created_at DESC);
```

---

### 🚨 **Scaling Strategy**

**Traffic Thresholds:**
- 0-100 users: Basic Vercel plan
- 100-1000 users: Vercel Pro ($20/month)
- 1000+ users: Enterprise plan atau multi-region

**Emergency Procedures:**
1. Monitor real-time metrics
2. Scale Supabase plan jika perlu
3. Enable CDN caching
4. Implement rate limiting

---

### 💰 **Cost Breakdown (1000 concurrent users)**

| Service | Plan | Cost/Month |
|---------|------|------------|
| Vercel | Pro | $20 |
| Supabase | Pro | $25 |
| Domain | - | $10-20 |
| **Total** | | **$55-65** |

**Notes:**
- Bandwidth costs minimal (<$5 untuk 1000 users)
- Supabase Pro includes 500MB database
- Monitoring included in Vercel Pro

## 🔧 Scripts

- `npm run dev` - Development server
- `npm run build` - Production build
- `npm run preview` - Preview production build
- `npm run lint` - ESLint check
- `npm run test` - Run tests

## 📁 Project Structure

```
src/
├── components/          # Reusable components
│   ├── ui/             # Shadcn/UI components
│   └── ...
├── context/            # React contexts (Auth, App)
├── hooks/              # Custom hooks
├── pages/              # Page components
├── lib/                # Utilities
└── types/              # TypeScript types
```

## 🔐 Authentication & Roles

- **Admin**: Full access (manage candidates, materials, voting controls)
- **Member/Guest**: Limited access (view materials, participate in voting)

## 📊 Database Schema

Aplikasi menggunakan Supabase dengan tabel:
- `candidates` - Data kandidat voting
- `materials` - File materi
- `profiles` - User profiles

## 🤝 Contributing

1. Fork repository
2. Buat feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

## 📝 License

This project is licensed under the MIT License.
