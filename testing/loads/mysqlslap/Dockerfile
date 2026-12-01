FROM oraclelinux:8

RUN dnf install -y mysql-release-el8 \
    && dnf module disable -y mysql \
    && dnf config-manager --enable ol8_MySQL84 \
    && dnf install -y mysql-community-client \
    && dnf clean all

ENTRYPOINT ["mysqlslap"]