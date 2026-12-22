-- Run daily with a restricted database job. Keep unresolved reports for review.
delete from public.api_limits where expires_at < now() - interval '1 day';
delete from public.newsletter_optins where confirmed_at is null and consented_at < now() - interval '2 days';
delete from public.reports where resolved_at < now() - interval '30 days';
