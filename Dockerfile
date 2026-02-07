FROM ubuntu:18.04

# Install dependencies and tools
RUN apt-get update && apt-get install -y \
    ca-certificates \
    net-tools \
    python2.7 \
    python-pkg-resources \
    python-apsw \
    libpython2.7 \
    wget \
    unzip \
    && rm -rf /var/lib/apt/lists/*

# Install Ace Stream Engine
WORKDIR /tmp
RUN wget "https://download.acestream.media/linux/acestream_3.1.75_ubuntu_18.04_x86_64.tar.gz" -O acestream.tar.gz && \
    tar zxf acestream.tar.gz && \
    mv acestream_3.1.75_ubuntu_18.04_x86_64 /opt/acestream && \
    rm acestream.tar.gz

# Setup environment
ENV LD_LIBRARY_PATH=/opt/acestream/lib
WORKDIR /opt/acestream

# key for remote access
RUN echo "key" > /opt/acestream/accesstoken

# Expose HTTP API port
EXPOSE 6878

# Run Ace Stream Engine
# --client-console: Enable command line interface
# --bind-all: Allow remote connections to HTTP API
# --access-token: Simple security token (optional, remove if not needed)
CMD ["/opt/acestream/acestreamengine", "--client-console", "--bind-all", "--http-port", "6878"]
