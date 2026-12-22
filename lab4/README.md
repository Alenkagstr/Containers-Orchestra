# ЛР 4. More Kubernetes

## Цель работы

Развернуть собственное приложение в Kubernetes с использованием Minikube, нескольких контейнеров, init-контейнера и постоянного хранилища.

## Описание приложения

BookDiary — книжный дневник на FastAPI для ведения списка книг, отслеживания прогресса чтения и хранения оценок и отзывов. Данные хранятся в PostgreSQL.

Приложение развёрнуто в отдельном namespace `bookdiary`, независимо от ресурсов ЛР 3.

## Ресурсы Kubernetes

| Ресурс | Назначение |
|---|---|
| Deployment `bookdiary` | Приложение на собственном образе `bookdiary:lab4` |
| Deployment `postgres` | База данных PostgreSQL 16 |
| Init-контейнер `init-db` | Ожидание доступности БД и создание таблицы `books` |
| Service `bookdiary` | Доступ к приложению через NodePort 30087 |
| Service `db` | Внутренний доступ к PostgreSQL через ClusterIP |
| ConfigMap | Настройки подключения к БД |
| Secret | Демонстрационный пароль БД |
| PVC `postgres-pvc` | Постоянное хранилище объёмом 1 ГиБ |

Для приложения настроены Liveness и Readiness пробы по `/health`, для PostgreSQL — Readiness через `pg_isready`. Добавлены метки `project` и `lab`.

## Запуск

Команды выполняются из папки `lab4`.

```powershell
minikube start --driver=docker
docker build -t bookdiary:lab4 .
minikube image load bookdiary:lab4
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/pvc.yaml
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/postgres-service.yaml
kubectl apply -f k8s/app-deployment.yaml
kubectl apply -f k8s/app-service.yaml
kubectl get all -n bookdiary
minikube service bookdiary -n bookdiary --url
```

Для доступа к приложению необходимо открыть полученный URL. При использовании Docker-драйвера на Windows терминал с туннелем необходимо оставить открытым.

## Результаты тестирования

- Оба Deployment и Pod успешно запущены, готовность — `1/1`.
- Init-контейнер успешно инициализировал базу данных.
- В интерфейсе приложения отображается добавленная книга «Маленький принц» со статусом прочитанной и 96 прочитанными страницами.
- После удаления Pod PostgreSQL командой `kubectl delete pod -n bookdiary -l app=postgres` Kubernetes автоматически создал новый Pod. После восстановления книга сохранилась благодаря постоянному хранилищу.

## Скриншоты

| № | Этап | Скриншот |
|---|---|---|
| 01 | Состояние кластера | [Скриншот](screenshots/01-cluster-status.png) |
| 02 | Сборка и загрузка образа | [Скриншот](screenshots/02-custom-image.png) |
| 03 | ConfigMap и Secret | [Скриншот](screenshots/03-configmap-secret.png) |
| 04 | Постоянное хранилище | [Скриншот](screenshots/04-persistent-volume.png) |
| 05 | Запуск PostgreSQL | [Скриншот](screenshots/05-postgres-deployment.png) |
| 06 | Запуск BookDiary | [Скриншот](screenshots/06-app-startup.png) |
| 07 | Выполнение init-контейнера | [Скриншот](screenshots/07-init-container.png) |
| 08 | Ресурсы Kubernetes | [Скриншот](screenshots/08-kubernetes-resources.png) |
| 09 | Работа приложения | [Скриншот](screenshots/09-bookdiary-working.png) |
| 10 | Восстановление Pod | [Скриншот](screenshots/10-pod-recovery.png) |

## Вывод

В ходе работы собственное приложение BookDiary и PostgreSQL развёрнуты в Kubernetes. Настроены взаимодействие сервисов, инициализация БД, проверки работоспособности и постоянное хранение данных. Подтверждено автоматическое восстановление Pod с сохранением данных.
