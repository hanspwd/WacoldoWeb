FROM maven:3.9.9-eclipse-temurin-21-alpine AS wacoldo-mvn-builder
WORKDIR /workspace

COPY pom.xml ./
COPY api-gateway/pom.xml api-gateway/pom.xml
COPY ms-auth-usuarios/pom.xml ms-auth-usuarios/pom.xml
COPY ms-usuarios-roles/pom.xml ms-usuarios-roles/pom.xml
COPY ms-catalogo-inventario/pom.xml ms-catalogo-inventario/pom.xml
COPY ms-carrito-pedidos/pom.xml ms-carrito-pedidos/pom.xml
COPY ms-contacto-mensajes/pom.xml ms-contacto-mensajes/pom.xml

COPY api-gateway/src api-gateway/src
COPY ms-auth-usuarios/src ms-auth-usuarios/src
COPY ms-usuarios-roles/src ms-usuarios-roles/src
COPY ms-catalogo-inventario/src ms-catalogo-inventario/src
COPY ms-carrito-pedidos/src ms-carrito-pedidos/src
COPY ms-contacto-mensajes/src ms-contacto-mensajes/src

RUN mvn -B package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
ARG MODULE
COPY --from=wacoldo-mvn-builder /workspace/${MODULE}/target/${MODULE}-1.0.0.jar /app/app.jar
ENV JAVA_TOOL_OPTIONS="-Xms64m -Xmx256m"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
