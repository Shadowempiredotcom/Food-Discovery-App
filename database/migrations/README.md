# Database Migrations

Run these SQL files in order on your Supabase database:

## Migration Order

1. **001_enable_extensions.sql** - Enable required PostgreSQL extensions (PostGIS, UUID)
2. **002_create_users_table.sql** - Create users and vendor_profiles tables
3. **003_create_posts_table.sql** - Create posts table with location support
4. **004_create_social_interactions_tables.sql** - Create likes, comments, follows, saved_posts tables

## Important Notes

- **PostGIS Extension**: The migrations will try to enable PostGIS for advanced location queries. If PostGIS is not available in your Supabase instance, the migrations will fallback to standard SQL functions.
- **Supabase Auth**: The users table references `auth.users` which is managed by Supabase Auth. Make sure authentication is set up first.
- **Row Level Security**: All tables have RLS enabled with appropriate policies for security.

## Running Migrations

1. Open your Supabase SQL Editor
2. Copy and paste each migration file in order
3. Execute each migration
4. Verify tables are created successfully

## Troubleshooting

### PostGIS Not Available
If you get errors about `ll_to_earth` or `earth_distance` functions:
- The migrations include fallback code using standard Haversine formula
- Location-based queries will still work, just with slightly different performance characteristics

### Users Table Already Exists
If you get errors about users table already existing:
- This is normal in Supabase as auth.users is managed by Supabase
- The migration creates a public.users table for custom fields
- Make sure to link it properly with auth.users

### Permission Errors
If you get permission errors:
- Make sure you're running as a database admin
- Check that RLS policies are correctly applied
- Verify that the authenticated and anon roles have proper grants