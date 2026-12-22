# Firebase Auth and Firestore emulators. Needs no Firebase account and no local Java.
FROM node:24-alpine
COPY --from=eclipse-temurin:25-jre-alpine /opt/java/openjdk /opt/java
ENV JAVA_HOME=/opt/java PATH="/opt/java/bin:$PATH"
RUN npm install -g firebase-tools@16.0.1 && firebase setup:emulators:firestore
WORKDIR /app
COPY firebase.json firestore.rules ./
EXPOSE 8080 9099
HEALTHCHECK --interval=2s --start-period=60s CMD wget -qO- http://127.0.0.1:9099/ && wget -qO- http://127.0.0.1:8080/
CMD ["firebase", "emulators:start", "--only", "auth,firestore", "--project", "demo-weightmate"]
