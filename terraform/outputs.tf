output "droplet_ip" {
  description = "Ephemeral public IPv4 of the droplet (changes on recreate — prefer reserved_ip for DNS)"
  value       = digitalocean_droplet.cheebo.ipv4_address
}

output "reserved_ip" {
  description = "Static Reserved IP — point your DNS A records here, never changes even if droplet is replaced"
  value       = digitalocean_reserved_ip.cheebo.ip_address
}

output "vpc_id" {
  description = "ID of the cheebo VPC"
  value       = digitalocean_vpc.cheebo.id
}
