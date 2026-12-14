output "droplet_ip" {
  description = "Public IPv4 of the droplet — automatically pointed at by the deploy workflow via name.com DNS API"
  value       = digitalocean_droplet.kivo.ipv4_address
}

output "vpc_id" {
  description = "ID of the kivo VPC"
  value       = digitalocean_vpc.kivo.id
}
