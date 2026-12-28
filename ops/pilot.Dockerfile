FROM postgres:17-alpine
COPY --chown=postgres:postgres db/migrations/001_foundation.sql ops/pilot-init ops/pilot.sql /pilot/
USER postgres
ENTRYPOINT ["sh", "/pilot/pilot-init"]
