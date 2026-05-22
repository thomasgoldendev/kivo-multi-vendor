terraform {
  required_version = ">= 1.0"
  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.0"
    }
  }

  backend "s3" {
    endpoints = {
      s3 = "https://fra1.digitaloceanspaces.com"
    }
    bucket                      = "cheebo"
    key                         = "terraform/terraform.tfstate"
    region                      = "us-east-1"
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    use_path_style              = true
  }
}

provider "digitalocean" {
  token = var.do_token
}

resource "digitalocean_domain" "cheebo" {
  count      = var.domain_name != "" ? 1 : 0
  name       = var.domain_name
  ip_address = digitalocean_droplet.cheebo.ipv4_address
}

resource "digitalocean_record" "www" {
  count  = var.domain_name != "" ? 1 : 0
  domain = digitalocean_domain.cheebo[0].id
  type   = "A"
  name   = "www"
  value  = digitalocean_droplet.cheebo.ipv4_address
  ttl    = 300
}

resource "digitalocean_vpc" "cheebo" {
  name     = "cheebo-vpc"
  region   = var.region
  ip_range = "192.168.1.0/24"
}

resource "digitalocean_droplet" "cheebo" {
  name      = var.droplet_name
  region    = var.region
  size      = var.droplet_size
  image     = "ubuntu-24-04-x64"
  ssh_keys  = [var.ssh_key_fingerprint]
  vpc_uuid  = digitalocean_vpc.cheebo.id
  tags      = ["cheebo"]

  user_data = <<-EOF
    #!/bin/bash
    set -euo pipefail

    apt-get update -y
    apt-get install -y ca-certificates curl gnupg lsb-release

    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    chmod a+r /etc/apt/keyrings/docker.asc

    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

    apt-get update -y
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

    systemctl enable docker
    systemctl start docker

    # Firewall via UFW
    apt-get install -y ufw
    ufw default deny incoming
    ufw default allow outgoing
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 5678/tcp
    ufw --force enable

    mkdir -p /app
  EOF
}
