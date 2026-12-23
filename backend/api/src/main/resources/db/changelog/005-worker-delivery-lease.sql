ALTER TABLE public.job_request
    ADD COLUMN delivery_expires_at timestamptz,
    ADD COLUMN delivery_worker_id varchar(128);

CREATE INDEX job_request_delivery_expiry_idx
    ON public.job_request (delivery_expires_at)
    WHERE delivery_expires_at IS NOT NULL;
