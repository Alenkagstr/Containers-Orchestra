# ЛР 4. More Kubernetes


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
- В интерфейсе приложения отображается добавленная книга с прочитанными страницами.
- После удаления Pod PostgreSQL командой `kubectl delete pod -n bookdiary -l app=postgres` Kubernetes автоматически создал новый Pod. После восстановления книга сохранилась благодаря постоянному хранилищу.


## Скриншоты

### 1. Проверка состояния кластера Minikube

![Состояние кластера](screenshots/01-cluster-status.png)

### 2. Сборка и загрузка собственного Docker-образа

![Кастомный образ](screenshots/02-custom-image.png)

### 3. Создание ConfigMap и Secret

![ConfigMap и Secret](screenshots/03-configmap-secret.png)

### 4. Создание постоянного хранилища

![PersistentVolume](screenshots/04-persistent-volume.png)

### 5. Запуск PostgreSQL

![Запуск PostgreSQL](screenshots/05-postgres-deployment.png)

### 6. Запуск приложения BookDiary

![Запуск приложения](screenshots/06-app-startup.png)

### 7. Выполнение init-контейнера

![Init-контейнер](screenshots/07-init-container.png)

### 8. Созданные ресурсы Kubernetes

![Ресурсы Kubernetes](screenshots/08-kubernetes-resources.png)

### 9. Работающее приложение BookDiary

![Интерфейс приложения](screenshots/09-bookdiary-working.png)

### 10. Автоматическое восстановление Pod PostgreSQL

![Восстановление Pod](screenshots/10-pod-recovery.png)


## Вывод

В ходе работы собственное приложение BookDiary и PostgreSQL развёрнуты в Kubernetes. Настроены взаимодействие сервисов, инициализация БД, проверки работоспособности и постоянное хранение данных. Подтверждено автоматическое восстановление Pod с сохранением данных.
