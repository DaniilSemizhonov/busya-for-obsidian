# Автообновление в Portainer

При пуше в `main` GitHub Actions запускает тесты, собирает образы API и рендерера для Linux amd64 и arm64 и публикует их в GHCR. После успешной публикации обоих образов workflow обновляет отдельную ветку `portainer`. В её `docker-compose.yml` записаны точные digest образов. Portainer проверяет эту ветку по расписанию. Падение тестов или сборки оставляет предыдущую версию стека доступной для развёртывания.

## Настройка стека

1. Дождитесь успешного первого запуска GitHub Actions и появления ветки `portainer`.
2. В Portainer откройте **Registries → Add registry → Custom registry**. Укажите `ghcr.io`, имя пользователя GitHub и classic PAT с правом `read:packages`. У пользователя должен быть доступ к обоим пакетам. Для чтения Git-репозитория настройте отдельный токен с доступом на чтение содержимого этого репозитория.
3. В окружении **Docker Standalone** откройте **Stacks → Add stack → Repository**. Укажите HTTPS-адрес приватного репозитория, включите **Authentication** и укажите токен чтения Git.
4. В поле **Repository reference** укажите `refs/heads/portainer`, в поле **Compose path** — `docker-compose.yml`. Если интерфейс предлагает выбрать реестр, выберите настроенный `ghcr.io`.
5. В переменные стека добавьте `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, `TELEGRAM_ALLOWED_CHANNEL_IDS` и отдельный `BACKEND_API_TOKEN`. Остальные параметры имеют значения по умолчанию. Храните секреты в Portainer.
6. Включите **GitOps updates → Polling** и задайте интервал, например 1 минуту. **Force redeployment** можно оставить выключенным. Новый digest меняет конфигурацию сервиса, поэтому Docker пересоздаёт соответствующий контейнер.
7. Нажмите **Deploy the stack**. База SQLite, Telegram-сессия и кеш хранятся в постоянных томах стека. Используйте то же имя стека при обновлениях.

Проверить первое развёртывание можно по состоянию сервисов в Portainer и запросом `curl -fsS http://127.0.0.1:8000/api/v1/health` с VPS. Если Telegram-сессии ещё нет, откройте **Console** контейнера `worker` и запустите `python -m app.cli auth`. После успешного входа worker подключится сам. Для живой проверки викторины следуйте [инструкции](../README.md#проверка-в-тестовом-канале). CLI проверки и активный worker используют одну блокировку сессии, поэтому для `test-schedule` потребуется остановить штатный worker и запустить временный контейнер с тем же томом сессии.

Источники

- [Настройка стека из Git и GitOps в Portainer](https://docs.portainer.io/user/docker/stacks/add)
- [Настройка Custom registry в Portainer](https://docs.portainer.io/admin/registries/add/custom)
- [Авторизация в GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)


## Вход в Telegram по QR

Для входа по QR откройте **Console** контейнера `worker` от пользователя `10001` и выполните `python -m app.cli auth-qr --obsidian`. Код появится в **Настройки → Busya → Telegram → Показать QR** после обновления стека и плагина. На телефоне с уже открытым аккаунтом Telegram выберите **Настройки → Устройства → Подключить устройство** и отсканируйте код. Если Telegram запросит пароль 2FA, введите его в консоли. После подтверждения worker использует ту же сохранённую сессию. Если QR истёк, повторите команду. Чтобы показать код прямо в консоли, запустите `auth-qr` без `--obsidian`.
