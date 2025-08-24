# City Whispers

## Overview

City Whispers is a location-based social application that creates ephemeral, romantic connections through anonymous memory sharing. Users can leave "Memory Threads" (location-based prompts) for others to discover and respond to with short, anonymous phrases. The app features real-time visual feedback through "Heart Echoes" that create ripple animations on an interactive map, and all content automatically disappears at sunrise each day, creating a fresh canvas for new stories.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development practices
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, accessible UI components
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Real-time Communication**: WebSocket integration for live updates and ripple animations
- **Maps**: Leaflet.js for interactive map functionality with custom markers and animations

### Backend Architecture
- **Framework**: Express.js with TypeScript for API endpoints and middleware
- **Real-time**: WebSocket server using 'ws' library for live features like Heart Echoes and notifications
- **Session Management**: UUID-based session system stored in localStorage for anonymous user tracking
- **Build System**: Vite for development and production builds with hot module replacement

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema Design**: 
  - Users table with session-based identification
  - Memory threads with location coordinates and expiration timestamps
  - Memory responses linked to threads
  - Heart echoes with location data for ripple effects
- **Data Relationships**: Proper foreign key relationships with cascade deletions for data integrity

### Authentication and Authorization
- **Anonymous System**: Session-based authentication using UUIDs stored in localStorage
- **No Traditional Auth**: Users remain anonymous throughout their experience
- **Session Persistence**: Sessions persist across browser sessions until manually cleared

### Key Features Architecture
- **Memory Threads**: Location-based prompts that expire at local sunrise time
- **Resonant Ripples**: Real-time WebSocket-powered ripple animations triggered by Heart Echoes
- **Sunrise Fading**: Automated cleanup system using cron jobs to clear expired content
- **Cinematic Intro**: One-time animated onboarding experience for new users

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting (@neondatabase/serverless)
- **Database Management**: Drizzle Kit for migrations and schema management

### UI and Styling
- **Component Library**: Radix UI primitives for accessible, unstyled components
- **Icons**: Lucide React for consistent iconography
- **Animation**: Custom CSS animations and transitions with Tailwind classes

### Development Tools
- **Build Tool**: Vite with React plugin for fast development and optimized builds
- **Code Quality**: TypeScript for static typing and better developer experience
- **Replit Integration**: Custom Vite plugins for Replit development environment

### Map Services
- **Leaflet**: Open-source mapping library for interactive map features
- **Map Tiles**: Default OpenStreetMap tiles (can be configured for custom providers)

### Utility Libraries
- **Date Handling**: date-fns for date manipulation and formatting
- **Form Validation**: Zod for runtime type validation with drizzle-zod integration
- **Styling Utilities**: clsx and class-variance-authority for conditional styling
- **WebSocket**: Native WebSocket API for real-time communication