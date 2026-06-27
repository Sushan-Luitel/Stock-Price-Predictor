FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY . /app

ENV FLASK_APP=prod_app.py
ENV FLASK_ENV=production

EXPOSE 8000

CMD ["gunicorn", "-b", "0.0.0.0:8000", "prod_app:app", "--workers", "4", "--threads", "4"]
