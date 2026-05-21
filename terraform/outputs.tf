output "droplet_ip" {
  description = "Public IPv4 of the droplet — automatically pointed at by the deploy workflow via name.com DNS API"
  value       = digitalocean_droplet.cheebo.ipv4_address
}

output "vpc_id" {
  description = "ID of the cheebo VPC"
  value       = digitalocean_vpc.cheebo.id
}
